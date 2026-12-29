import type { Donation } from "@prisma/client"

import { ApiError } from "@/lib/api-error"
import { db, type Tx } from "@/lib/db"
import { hasActiveRescue, lockDonation, setDonationStatus } from "@/lib/donations/status"
import { findNearestVolunteer } from "@/lib/matching"
import { notify } from "@/lib/notifications"
import { publishLocation, refreshUsers } from "@/lib/realtime/server"
import { evaluateGeofence } from "@/lib/rescue/geofence"
import { generatePickupOtp, verifyPickupOtp } from "@/lib/rescue/otp"
import { activeRescueStatuses } from "@/lib/status"
import type { LocationInput } from "@/lib/validation"

const OFFER_DURATION_MS = 45_000
const OTP_DURATION_MS = 10 * 60_000
const OTP_MAX_ATTEMPTS = 5

// Any constant works; it only has to be the same for every dispatch.
const DISPATCH_LOCK = 1

/** Locks the assignment row so its transitions run one at a time. */
async function lockAssignment(tx: Tx, id: string) {
  await tx.$queryRaw`SELECT 1 FROM "RescueAssignment" WHERE "id" = ${id} FOR UPDATE`

  const assignment = await tx.rescueAssignment.findUnique({
    where: { id },
    include: { donation: { include: { assignedNgo: true } } },
  })

  if (!assignment?.donation.assignedNgo) {
    throw new ApiError(404, "Rescue not found.")
  }

  return { ...assignment, ngo: assignment.donation.assignedNgo }
}

async function lockVolunteerAssignment(tx: Tx, id: string, volunteerId: string) {
  const assignment = await lockAssignment(tx, id)

  if (assignment.volunteerId !== volunteerId) {
    throw new ApiError(404, "Rescue not found.")
  }

  return assignment
}

/**
 * Offers an accepted donation to the nearest volunteer who has not seen it and
 * returns their user id, or tells the NGO that nobody is left.
 */
export async function offerToNearestVolunteer(
  tx: Tx,
  donation: Donation,
  ngoUserId: string,
) {
  // Without this, two donations could pick the same volunteer at once.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(${DISPATCH_LOCK})`

  // An offer never outlives the pickup deadline.
  const now = Date.now()
  const offerExpiresAt = new Date(
    Math.min(now + OFFER_DURATION_MS, donation.pickupBy.getTime()),
  )
  const volunteer =
    offerExpiresAt.getTime() > now ? await findNearestVolunteer(tx, donation) : null

  if (!volunteer) {
    await notify(tx, [ngoUserId], {
      title: "No volunteer available",
      body: `Nobody nearby can carry ${donation.foodType} right now. Collect it yourself, or search again before the pickup deadline.`,
    })
    return null
  }

  await tx.rescueAssignment.create({
    data: {
      donationId: donation.id,
      volunteerId: volunteer.userId,
      distanceKm: volunteer.distanceKm,
      offerExpiresAt,
    },
  })
  await notify(tx, [volunteer.userId], {
    title: "New rescue offer",
    body: `Pickup ${volunteer.distanceKm.toFixed(1)} km away. Respond before the offer expires.`,
  })
  return volunteer.userId
}

export async function requestVolunteer(donationId: string, ngoUserId: string) {
  const volunteerId = await db.$transaction(async (tx) => {
    const donation = await lockDonation(tx, donationId)

    if (donation?.assignedNgoId !== ngoUserId) {
      throw new ApiError(404, "Donation not found.")
    }

    if (donation.status !== "ACCEPTED" || hasActiveRescue(donation)) {
      throw new ApiError(409, "This donation is already being collected.")
    }

    if (donation.pickupBy <= new Date()) {
      throw new ApiError(409, "The pickup deadline has passed.")
    }

    const volunteerId = await offerToNearestVolunteer(tx, donation, ngoUserId)

    if (!volunteerId) {
      throw new ApiError(409, "No volunteer nearby is available right now.")
    }

    return volunteerId
  })

  await refreshUsers([ngoUserId, volunteerId])
}

/** Offers a donation to the next volunteer after an offer for it was closed. */
async function passOn(donationId: string, previousVolunteerId: string) {
  const affected = await db.$transaction(async (tx) => {
    const donation = await lockDonation(tx, donationId)

    // The NGO may have acted since the offer closed.
    if (
      !donation?.assignedNgoId ||
      donation.status !== "ACCEPTED" ||
      hasActiveRescue(donation)
    ) {
      return []
    }

    const ngoUserId = donation.assignedNgoId
    const volunteerId = await offerToNearestVolunteer(tx, donation, ngoUserId)
    return volunteerId ? [ngoUserId, volunteerId] : [ngoUserId]
  })

  await refreshUsers([previousVolunteerId, ...affected])
}

export async function reassignExpiredOffers() {
  // Close them all first, so that each volunteer is free for the others' offers.
  const expired = await db.rescueAssignment.updateManyAndReturn({
    where: { status: "OFFERED", offerExpiresAt: { lte: new Date() } },
    data: { status: "EXPIRED" },
  })

  for (const { donationId, volunteerId } of expired) {
    await passOn(donationId, volunteerId)
  }
}

export async function rejectOffer(id: string, volunteerId: string) {
  const donationId = await db.$transaction(async (tx) => {
    const { status, donationId } = await lockVolunteerAssignment(tx, id, volunteerId)

    if (status !== "OFFERED") {
      throw new ApiError(409, "This offer is no longer open.")
    }

    await tx.rescueAssignment.update({
      where: { id },
      data: { status: "REJECTED" },
    })
    return donationId
  })

  await passOn(donationId, volunteerId)
}

export async function acceptOffer(id: string, volunteerId: string) {
  const affected = await db.$transaction(async (tx) => {
    const { status, offerExpiresAt, donation, ngo } = await lockVolunteerAssignment(
      tx,
      id,
      volunteerId,
    )

    if (status !== "OFFERED" || offerExpiresAt <= new Date()) {
      throw new ApiError(409, "This offer is no longer open.")
    }

    await tx.rescueAssignment.update({
      where: { id },
      data: { status: "EN_ROUTE_TO_PICKUP" },
    })
    await tx.volunteerProfile.update({
      where: { userId: volunteerId },
      data: { isAvailable: false },
    })
    await setDonationStatus(tx, donation.id, {
      status: "PICKUP_IN_PROGRESS",
      actorUserId: volunteerId,
    })
    await notify(tx, [ngo.userId], {
      title: "Volunteer assigned",
      body: "A volunteer is travelling to the pickup.",
    })
    return [donation.donorId, ngo.userId, volunteerId]
  })

  await refreshUsers(affected)
}

/** Lets the NGO take a rescue back from a volunteer who has not collected it. */
export async function releaseVolunteer(id: string, ngoUserId: string) {
  const affected = await db.$transaction(async (tx) => {
    const { donation, ngo, status, volunteerId } = await lockAssignment(tx, id)

    if (ngo.userId !== ngoUserId) {
      throw new ApiError(404, "Rescue not found.")
    }

    if (status !== "EN_ROUTE_TO_PICKUP" && status !== "ARRIVED_AT_PICKUP") {
      throw new ApiError(409, "This volunteer can no longer be released.")
    }

    await tx.rescueAssignment.update({
      where: { id },
      data: { status: "RELEASED" },
    })
    await setDonationStatus(tx, donation.id, {
      status: "ACCEPTED",
      actorUserId: ngoUserId,
      note: "Volunteer released",
    })
    await notify(tx, [volunteerId], {
      title: "Rescue released",
      body: `${ngo.orgName} no longer needs you to collect ${donation.foodType}.`,
    })
    return [donation.donorId, ngoUserId, volunteerId]
  })

  await refreshUsers(affected)
}

/** Stores a GPS fix and detects arrival at the pickup or the NGO. */
export async function recordLocation(
  id: string,
  volunteerId: string,
  position: LocationInput,
) {
  const { status, seenAt, affected } = await db.$transaction(async (tx) => {
    const { donation, ngo, ...assignment } = await lockVolunteerAssignment(
      tx,
      id,
      volunteerId,
    )

    if (
      assignment.status === "OFFERED" ||
      !activeRescueStatuses.includes(assignment.status)
    ) {
      throw new ApiError(409, "This rescue is not in progress.")
    }

    const now = new Date()
    const toPickup = assignment.status === "EN_ROUTE_TO_PICKUP"
    const toNgo = assignment.status === "EN_ROUTE_TO_NGO"
    const { arrived, enteredAt } =
      toPickup || toNgo
        ? evaluateGeofence({
            position,
            target: toPickup ? donation : ngo,
            enteredAt: assignment.geofenceEnteredAt,
            now,
          })
        : { arrived: false, enteredAt: null }
    const status = !arrived
      ? assignment.status
      : toPickup
        ? "ARRIVED_AT_PICKUP"
        : "ARRIVED_AT_NGO"

    await tx.rescueAssignment.update({
      where: { id },
      data: {
        status,
        lastLat: position.lat,
        lastLng: position.lng,
        lastLocationAt: now,
        geofenceEnteredAt: arrived ? null : enteredAt,
      },
    })

    if (!arrived) {
      return { status, seenAt: now, affected: [] }
    }

    if (toPickup) {
      await notify(tx, [donation.donorId], {
        title: "Volunteer arrived for pickup",
        body: "Hand over the food, then give the volunteer a pickup code.",
      })
    } else {
      await notify(tx, [ngo.userId], {
        title: "Volunteer arrived at your NGO",
        body: "Check the food, then confirm you received it.",
      })
    }

    return { status, seenAt: now, affected: [donation.donorId, ngo.userId] }
  })

  await Promise.all([
    publishLocation(id, {
      lat: position.lat,
      lng: position.lng,
      seenAt: seenAt.toISOString(),
    }),
    refreshUsers(affected),
  ])
  return { status }
}

export async function createPickupOtp(id: string, donorId: string) {
  return db.$transaction(async (tx) => {
    const assignment = await lockAssignment(tx, id)

    if (assignment.donation.donorId !== donorId) {
      throw new ApiError(404, "Rescue not found.")
    }

    if (assignment.status !== "ARRIVED_AT_PICKUP") {
      throw new ApiError(409, "The code is available once the volunteer arrives.")
    }

    const { code, hash } = generatePickupOtp(id)
    const expiresAt = new Date(Date.now() + OTP_DURATION_MS)

    await tx.rescueAssignment.update({
      where: { id },
      data: {
        pickupOtpHash: hash,
        pickupOtpExpiresAt: expiresAt,
        pickupOtpAttempts: 0,
      },
    })
    return { code, expiresAt }
  })
}

export async function verifyPickup(id: string, volunteerId: string, code: string) {
  const { attemptsLeft, affected } = await db.$transaction(async (tx) => {
    const assignment = await lockVolunteerAssignment(tx, id, volunteerId)
    const { donation, ngo, pickupOtpHash, pickupOtpExpiresAt } = assignment

    if (assignment.status !== "ARRIVED_AT_PICKUP") {
      throw new ApiError(409, "The pickup cannot be confirmed at this stage.")
    }

    if (
      !pickupOtpHash ||
      !pickupOtpExpiresAt ||
      pickupOtpExpiresAt <= new Date() ||
      assignment.pickupOtpAttempts >= OTP_MAX_ATTEMPTS
    ) {
      throw new ApiError(409, "Ask the donor to generate a new code.")
    }

    if (!verifyPickupOtp(id, code, pickupOtpHash)) {
      // Returned rather than thrown so that the attempt is committed.
      const { pickupOtpAttempts } = await tx.rescueAssignment.update({
        where: { id },
        data: { pickupOtpAttempts: { increment: 1 } },
      })
      return { attemptsLeft: OTP_MAX_ATTEMPTS - pickupOtpAttempts, affected: [] }
    }

    await tx.rescueAssignment.update({
      where: { id },
      data: {
        status: "EN_ROUTE_TO_NGO",
        pickupOtpHash: null,
        pickupOtpExpiresAt: null,
      },
    })
    await setDonationStatus(tx, donation.id, {
      status: "PICKED_UP",
      actorUserId: volunteerId,
      note: "Pickup code verified",
    })
    await notify(tx, [ngo.userId], {
      title: "Food picked up",
      body: `${donation.foodType} is on its way to you.`,
    })
    return {
      attemptsLeft: null,
      affected: [donation.donorId, ngo.userId, volunteerId],
    }
  })

  if (attemptsLeft !== null) {
    throw new ApiError(400, `Incorrect code. Attempts left: ${attemptsLeft}.`)
  }

  await refreshUsers(affected)
}

export async function confirmDelivery(id: string, ngoUserId: string) {
  const affected = await db.$transaction(async (tx) => {
    const { donation, ngo, status, volunteerId } = await lockAssignment(tx, id)

    if (ngo.userId !== ngoUserId) {
      throw new ApiError(404, "Rescue not found.")
    }

    // The NGO's word is enough: GPS may never register the arrival.
    if (status !== "EN_ROUTE_TO_NGO" && status !== "ARRIVED_AT_NGO") {
      throw new ApiError(409, "The food has not been picked up yet.")
    }

    await tx.rescueAssignment.update({
      where: { id },
      data: { status: "DELIVERED" },
    })
    await setDonationStatus(tx, donation.id, {
      status: "DELIVERED",
      actorUserId: ngoUserId,
    })
    await notify(tx, [donation.donorId, volunteerId], {
      title: "Delivery complete",
      body: `${ngo.orgName} received ${donation.foodType}.`,
    })
    return [donation.donorId, ngoUserId, volunteerId]
  })

  await refreshUsers(affected)
}
