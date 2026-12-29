"use client"

import type { DonationStatus, RescueAssignmentStatus } from "@prisma/client"
import { ArrowRightIcon, CheckIcon, UsersThreeIcon, XIcon } from "@phosphor-icons/react"
import { useRouter } from "next/navigation"

import { ActionButton } from "@/components/action-button"
import { ErrorAlert } from "@/components/error-alert"
import { api } from "@/lib/api-client"
import { currentPosition } from "@/lib/geolocation"
import { nextSelfPickupStatus } from "@/lib/status"
import { useAction } from "@/lib/use-action"

const selfPickupLabel = {
  PICKUP_IN_PROGRESS: "Collect it ourselves",
  PICKED_UP: "Mark picked up",
  DELIVERED: "Mark delivered",
}

/** The steps the NGO can take next: with a volunteer, or by collecting itself. */
export function DeliveryActions({
  donationId,
  status,
  rescue,
}: {
  donationId: string
  status: DonationStatus
  rescue: { id: string; status: RescueAssignmentStatus } | null
}) {
  const router = useRouter()
  const { pending, error, run } = useAction()
  const nextStatus = nextSelfPickupStatus(status)

  const act = (action: () => Promise<unknown>) =>
    run(async () => {
      await action()
      return () => router.refresh()
    })

  if (rescue) {
    const collected = rescue.status === "EN_ROUTE_TO_NGO" || rescue.status === "ARRIVED_AT_NGO"
    const post = (path: string) => act(() => api("POST", `/api/rescue-assignments/${rescue.id}/${path}`))

    return rescue.status === "OFFERED" ? null : (
      <>
        {collected ? (
          <ActionButton icon={CheckIcon} pending={pending} onClick={() => post("confirm-delivery")}>
            Confirm food received
          </ActionButton>
        ) : (
          <ActionButton icon={XIcon} pending={pending} variant="outline" onClick={() => post("release")}>
            Release volunteer
          </ActionButton>
        )}
        <ErrorAlert message={error} />
      </>
    )
  }

  if (!nextStatus) {
    return <p className="text-success font-semibold">This food was delivered.</p>
  }

  const advance = async () => {
    // The position is shown to the donor when available, but is not required.
    const coords = await currentPosition().catch(() => undefined)
    await api("PATCH", `/api/donations/${donationId}/status`, {
      nextStatus,
      location: coords && { lat: coords.latitude, lng: coords.longitude },
    })
  }

  return (
    <>
      {status === "ACCEPTED" ? (
        <>
          <p className="text-muted-foreground">
            No volunteer has taken this rescue. Search again, or collect the food yourself.
          </p>
          <ActionButton
            icon={UsersThreeIcon}
            pending={pending}
            onClick={() => act(() => api("POST", `/api/donations/${donationId}/rescue-assignments`))}
          >
            Search for a volunteer
          </ActionButton>
        </>
      ) : null}
      <ActionButton
        icon={ArrowRightIcon}
        pending={pending}
        variant={status === "ACCEPTED" ? "outline" : "default"}
        onClick={() => act(advance)}
      >
        {selfPickupLabel[nextStatus]}
      </ActionButton>
      <ErrorAlert message={error} />
    </>
  )
}
