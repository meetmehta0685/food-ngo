"use client"

import type { RescueAssignmentStatus } from "@prisma/client"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"

import { ErrorAlert } from "@/components/error-alert"
import { api } from "@/lib/api-client"
import { currentPosition } from "@/lib/geolocation"
import { MAX_ACCURACY_METERS } from "@/lib/rescue/geofence"

const REPORT_DELAY_MS = 8_000

/** Reports the phone's position for as long as a rescue is open on screen. */
export function LocationTracker({
  assignmentId,
  status,
}: {
  assignmentId: string
  status: RescueAssignmentStatus
}) {
  const router = useRouter()
  const [accuracy, setAccuracy] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Polling, because watchPosition goes quiet while the phone is still and
  // arrival needs a second fix from the same place.
  useEffect(() => {
    let active = true
    let timer: ReturnType<typeof setTimeout>

    const report = async () => {
      try {
        const { latitude: lat, longitude: lng, accuracy } = await currentPosition()
        if (!active) return

        const result = await api<{ status: RescueAssignmentStatus }>(
          "POST",
          `/api/rescue-assignments/${assignmentId}/location`,
          { lat, lng, accuracy },
        )
        if (!active) return

        setAccuracy(accuracy)
        setError(null)
        if (result.status !== status) router.refresh()
      } catch (caught) {
        if (active) setError(caught instanceof Error ? caught.message : "Location update failed.")
      }

      if (active) timer = setTimeout(report, REPORT_DELAY_MS)
    }

    void report()
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [assignmentId, status, router])

  return (
    <div className="flex flex-col gap-3 border-t pt-5">
      <p className="text-muted-foreground tabular">
        {accuracy === null
          ? "Finding your location. Keep this page open during the rescue."
          : accuracy <= MAX_ACCURACY_METERS
            ? `Sharing your location, accurate to ${Math.round(accuracy)} m.`
            : `Your location is only accurate to ${Math.round(accuracy)} m. Arrival needs ${MAX_ACCURACY_METERS} m or better.`}
      </p>
      <ErrorAlert message={error} />
    </div>
  )
}
