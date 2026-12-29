"use client"

import { useRouter } from "next/navigation"
import { useEffect, useEffectEvent } from "react"

import { ErrorAlert } from "@/components/error-alert"
import { Card, CardHeader } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { api } from "@/lib/api-client"
import { formatDateTime } from "@/lib/format-date"
import { currentPosition } from "@/lib/geolocation"
import { useAction } from "@/lib/use-action"

// Dispatch ignores volunteers whose location is more than ten minutes old.
const LOCATION_REFRESH_MS = 4 * 60_000
const CHECK_MS = 30_000

export function AvailabilityControl({
  isAvailable,
  lastLocationAt,
}: {
  isAvailable: boolean
  lastLocationAt: Date | null
}) {
  const router = useRouter()
  // Shared by the switch and the background refresh: a refresh that finished
  // after going off duty would put the volunteer back on duty.
  const { pending, error, run } = useAction()

  const save = (available: boolean) =>
    run(async () => {
      const coords = available ? await currentPosition() : null
      await api("PATCH", "/api/volunteer/availability", {
        isAvailable: available,
        lat: coords?.latitude,
        lng: coords?.longitude,
      })
      return () => router.refresh()
    })

  const keepLocationFresh = useEffectEvent(() => {
    const age = Date.now() - (lastLocationAt?.getTime() ?? 0)
    if (!pending && age > LOCATION_REFRESH_MS) save(true)
  })

  useEffect(() => {
    if (!isAvailable) {
      return
    }

    keepLocationFresh()
    const interval = setInterval(keepLocationFresh, CHECK_MS)
    return () => clearInterval(interval)
  }, [isAvailable])

  return (
    <Card>
      <div className="flex items-start justify-between gap-6">
        <CardHeader
          title={isAvailable ? "You are on duty" : "You are off duty"}
          description="While you are on duty, your location is used to find rescues near you."
        />
        <Switch
          checked={isAvailable}
          disabled={pending}
          onCheckedChange={save}
          aria-label="On duty"
        />
      </div>
      {isAvailable && lastLocationAt ? (
        <p className="text-muted-foreground tabular">
          Location shared {formatDateTime(lastLocationAt)}
        </p>
      ) : null}
      <ErrorAlert message={error} />
    </Card>
  )
}
