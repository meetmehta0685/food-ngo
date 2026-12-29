import type { Donation } from "@prisma/client"

import { ApiError } from "@/lib/api-error"
import { db, type Tx } from "@/lib/db"
import { hasActiveRescue, lockDonation, setDonationStatus } from "@/lib/donations/status"
import { findNgosInRange } from "@/lib/matching"
import { notify } from "@/lib/notifications"
import { refreshUsers } from "@/lib/realtime/server"
import { offerToNearestVolunteer } from "@/lib/rescue/service"
import { nextSelfPickupStatus } from "@/lib/status"
import type { DonationInput, SelfPickupInput } from "@/lib/validation"

const NGOS_ASKED_AT_ONCE = 3

/** Asks up to `count` more NGOs, nearest first, and returns their user ids. */
async function askNearestNgos(
  tx: Tx,
  donation: Donation,
  actorUserId: string,
  count: number,
) {
  const ngos =
    donation.pickupBy > new Date()
      ? (await findNgosInRange(tx, donation)).slice(0, count)
      : []
  const ngoIds = ngos.map(({ userId }) => userId)

  if (ngos.length === 0) {
    return ngoIds
  }

  await tx.ngoMatchCandidate.createMany({
    data: ngos.map(({ userId, distanceKm }) => ({
      donationId: donation.id,
      ngoUserId: userId,
      distanceKm,
    })),
  })
  await notify(tx, ngoIds, {
    title: "New food pickup nearby",
    body: `${donation.foodType}, ${donation.quantity}. The first NGO to accept gets it.`,
  })

  if (donation.status !== "NOTIFIED") {
    await setDonationStatus(tx, donation.id, { status: "NOTIFIED", actorUserId })
  }

  return ngoIds
}

function tellDonorNobodyIsLeft(tx: Tx, donation: Donation) {
  return notify(tx, [donation.donorId], {
    title: "No NGO available",
    body: `No NGO in range can take ${donation.foodType} right now.`,
  })
}

export async function createDonation(donorId: string, input: DonationInput) {
  const { donation, ngoIds } = await db.$transaction(async (tx) => {
    const donation = await tx.donation.create({
      data: {
        ...input,
        donorId,
        statusEvents: { create: { status: "REPORTED", actorUserId: donorId } },
      },
    })

    const ngoIds = await askNearestNgos(tx, donation, donorId, NGOS_ASKED_AT_ONCE)

    if (ngoIds.length === 0) {
      await tellDonorNobodyIsLeft(tx, donation)
    }

    return { donation, ngoIds }
  })

  await refreshUsers([donorId, ...ngoIds])
  return { donationId: donation.id }
}

export async function respondToMatch(
  matchId: string,
  ngoUserId: string,
  decision: "ACCEPT" | "DECLINE",
) {
  const { donationId, affected } = await db.$transaction(async (tx) => {
    const match = await tx.ngoMatchCandidate.findUnique({
      where: { id: matchId, ngoUserId },
    })
    const donation = match && (await lockDonation(tx, match.donationId))

    if (!donation) {
      throw new ApiError(404, "Rescue request not found.")
    }

    const pending = donation.matches.filter(({ state }) => state === "PENDING")
    const others = pending.filter(({ id }) => id !== matchId)

    // Accepting expires every other match, so only one NGO can pass this.
    if (pending.length === others.length) {
      throw new ApiError(409, "This request was already resolved.")
    }

    const affected = [donation.donorId]

    if (decision === "DECLINE") {
      await tx.ngoMatchCandidate.update({
        where: { id: matchId },
        data: { state: "DECLINED" },
      })

      const replacement = await askNearestNgos(tx, donation, ngoUserId, 1)
      affected.push(...replacement)

      if (replacement.length + others.length === 0) {
        await setDonationStatus(tx, donation.id, {
          status: "REPORTED",
          actorUserId: ngoUserId,
          note: "Every NGO in range declined",
        })
        await tellDonorNobodyIsLeft(tx, donation)
      }
    } else {
      if (donation.pickupBy <= new Date()) {
        throw new ApiError(409, "The pickup deadline has passed.")
      }

      await tx.ngoMatchCandidate.updateMany({
        where: { donationId: donation.id, state: "PENDING" },
        data: { state: "EXPIRED" },
      })
      await tx.ngoMatchCandidate.update({
        where: { id: matchId },
        data: { state: "ACCEPTED" },
      })
      await tx.donation.update({
        where: { id: donation.id },
        data: { assignedNgoId: ngoUserId },
      })
      await setDonationStatus(tx, donation.id, {
        status: "ACCEPTED",
        actorUserId: ngoUserId,
      })

      const volunteerId = await offerToNearestVolunteer(tx, donation, ngoUserId)
      affected.push(...others.map((other) => other.ngoUserId))
      if (volunteerId) affected.push(volunteerId)
    }

    return { donationId: donation.id, affected }
  })

  await refreshUsers([ngoUserId, ...affected])
  return { donationId }
}

/** Advances a donation the NGO is collecting without a volunteer. */
export async function advanceSelfPickup(
  donationId: string,
  ngoUserId: string,
  { nextStatus, location }: SelfPickupInput,
) {
  const donorId = await db.$transaction(async (tx) => {
    const donation = await lockDonation(tx, donationId)

    if (donation?.assignedNgoId !== ngoUserId) {
      throw new ApiError(404, "Donation not found.")
    }

    if (
      nextStatus !== nextSelfPickupStatus(donation.status) ||
      hasActiveRescue(donation)
    ) {
      throw new ApiError(409, "This donation has already moved on.")
    }

    await setDonationStatus(tx, donationId, {
      status: nextStatus,
      actorUserId: ngoUserId,
      ...location,
    })

    if (nextStatus === "DELIVERED") {
      await notify(tx, [donation.donorId], {
        title: "Delivery complete",
        body: `The NGO received ${donation.foodType}.`,
      })
    }

    return donation.donorId
  })

  await refreshUsers([donorId, ngoUserId])
}
