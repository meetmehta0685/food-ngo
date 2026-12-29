import type { Tx } from "@/lib/db"
import { haversineKm, type Point } from "@/lib/geo"
import { activeRescueStatuses } from "@/lib/status"

const LOCATION_FRESHNESS_MS = 10 * 60_000

type Candidate = Point & { userId: string; serviceRadiusKm: number }

export function rankInRange(pickup: Point, candidates: Candidate[]) {
  return candidates
    .map((candidate) => ({
      userId: candidate.userId,
      distanceKm: haversineKm(candidate, pickup),
      serviceRadiusKm: candidate.serviceRadiusKm,
    }))
    .filter(({ distanceKm, serviceRadiusKm }) => distanceKm <= serviceRadiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm)
}

/** NGOs in range, nearest first, that have not been asked about this donation. */
export async function findNgosInRange(tx: Tx, donation: Point & { id: string }) {
  const ngos = await tx.ngoProfile.findMany({
    where: { matches: { none: { donationId: donation.id } } },
  })

  return rankInRange(donation, ngos)
}

/** The closest free volunteer in range that has not been offered this donation. */
export async function findNearestVolunteer(
  tx: Tx,
  donation: Point & { id: string; estimatedWeightKg: number },
) {
  const volunteers = await tx.volunteerProfile.findMany({
    where: {
      isAvailable: true,
      lastLocationAt: { gte: new Date(Date.now() - LOCATION_FRESHNESS_MS) },
      capacityKg: { gte: donation.estimatedWeightKg },
      assignments: {
        none: {
          OR: [
            { donationId: donation.id },
            { status: { in: activeRescueStatuses } },
          ],
        },
      },
    },
  })

  return rankInRange(
    donation,
    volunteers.flatMap(({ currentLat, currentLng, ...volunteer }) =>
      currentLat === null || currentLng === null
        ? []
        : [{ ...volunteer, lat: currentLat, lng: currentLng }],
    ),
  ).at(0)
}
