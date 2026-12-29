import type { DonationStatus, RescueAssignment } from "@prisma/client"

import type { Tx } from "@/lib/db"
import type { Point } from "@/lib/geo"
import { activeRescueStatuses } from "@/lib/status"

/** Locks the donation row so concurrent decisions about it run one at a time. */
export async function lockDonation(tx: Tx, id: string) {
  await tx.$queryRaw`SELECT 1 FROM "Donation" WHERE "id" = ${id} FOR UPDATE`

  return tx.donation.findUnique({
    where: { id },
    include: { matches: true, rescueAssignments: true },
  })
}

/** Whether a volunteer has been offered or is carrying this donation. */
export function hasActiveRescue(donation: { rescueAssignments: RescueAssignment[] }) {
  return donation.rescueAssignments.some(({ status }) =>
    activeRescueStatuses.includes(status),
  )
}

/** Moves a donation to a status and records who did it. */
export async function setDonationStatus(
  tx: Tx,
  donationId: string,
  event: { status: DonationStatus; actorUserId: string; note?: string } & Partial<Point>,
) {
  await tx.donation.update({
    where: { id: donationId },
    data: { status: event.status, statusEvents: { create: event } },
  })
}
