import { haversineKm, type Point } from "@/lib/geo"

export const MAX_ACCURACY_METERS = 50
export const DWELL_MS = 20_000
const RADIUS_METERS = 125

/**
 * Arrival needs two accurate fixes inside the radius at least DWELL_MS apart.
 * An inaccurate fix neither starts nor resets the timer.
 */
export function evaluateGeofence(input: {
  position: Point & { accuracy: number }
  target: Point
  enteredAt: Date | null
  now: Date
}): { arrived: boolean; enteredAt: Date | null } {
  const { position, target, now } = input

  if (position.accuracy > MAX_ACCURACY_METERS) {
    return { arrived: false, enteredAt: input.enteredAt }
  }

  if (haversineKm(position, target) * 1000 > RADIUS_METERS) {
    return { arrived: false, enteredAt: null }
  }

  const enteredAt = input.enteredAt ?? now
  return { arrived: now.getTime() - enteredAt.getTime() >= DWELL_MS, enteredAt }
}
