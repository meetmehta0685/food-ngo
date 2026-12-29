"use client"

import { useEffect } from "react"

import { notificationsRead } from "@/components/notifications/notification-bell"
import { api } from "@/lib/api-client"

/** Marks everything read once shown, and again when a newer one appears. */
export function MarkNotificationsRead({ latestId }: { latestId: string }) {
  useEffect(() => {
    // On failure they simply stay unread until the next visit.
    api("PATCH", "/api/notifications").then(notificationsRead, () => {})
  }, [latestId])

  return null
}
