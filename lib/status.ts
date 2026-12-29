import type { DonationStatus, RescueAssignmentStatus } from "@prisma/client"

export const donationStatusOrder: DonationStatus[] = [
  "REPORTED",
  "NOTIFIED",
  "ACCEPTED",
  "PICKUP_IN_PROGRESS",
  "PICKED_UP",
  "DELIVERED",
]

/** Statuses in which an assignment blocks both its donation and its volunteer. */
export const activeRescueStatuses: RescueAssignmentStatus[] = [
  "OFFERED",
  "EN_ROUTE_TO_PICKUP",
  "ARRIVED_AT_PICKUP",
  "EN_ROUTE_TO_NGO",
  "ARRIVED_AT_NGO",
]

/** The next step when the NGO collects the food itself. */
export function nextSelfPickupStatus(status: DonationStatus) {
  switch (status) {
    case "ACCEPTED":
      return "PICKUP_IN_PROGRESS"
    case "PICKUP_IN_PROGRESS":
      return "PICKED_UP"
    case "PICKED_UP":
      return "DELIVERED"
    default:
      return null
  }
}

/** The status shown to the donor, who should know when nobody took the food. */
export function donationLabel({ status, pickupBy }: { status: DonationStatus; pickupBy: Date }) {
  const unclaimed = status === "REPORTED" || status === "NOTIFIED"
  return unclaimed && pickupBy <= new Date() ? "Not claimed in time" : enumLabel(status)
}

/** "ARRIVED_AT_NGO" → "Arrived at NGO" */
export function enumLabel(value: string) {
  const words = value.toLowerCase().replaceAll("_", " ").replace("ngo", "NGO")
  return words.charAt(0).toUpperCase() + words.slice(1)
}
