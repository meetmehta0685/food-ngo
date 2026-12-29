"use client"

import { BellIcon } from "@phosphor-icons/react"
import { useRouter } from "next/navigation"
import { useEffect, useEffectEvent, useRef, useState } from "react"
import { toast } from "sonner"

import { ButtonLink } from "@/components/button-link"
import { Badge } from "@/components/ui/badge"
import { api } from "@/lib/api-client"
import { userChannel } from "@/lib/realtime/channels"
import { useChannel } from "@/lib/realtime/use-channel"

const READ_EVENT = "notifications:read"
const POLL_MS = 30_000

/** Tells the bell that everything has been read. */
export const notificationsRead = () => {
  window.dispatchEvent(new Event(READ_EVENT))
}

/** The unread count, and the signal that keeps the open page up to date. */
export function NotificationBell({ userId }: { userId: string }) {
  const router = useRouter()
  const [unread, setUnread] = useState(0)
  const previous = useRef<number | null>(null)

  const loadUnread = () =>
    api<{ unread: number }>("GET", "/api/notifications").then(
      (result) => {
        if (previous.current !== null && result.unread > previous.current) {
          toast.info("You have a new notification.")
        }

        previous.current = result.unread
        setUnread(result.unread)
      },
      () => {}, // The next poll tries again.
    )

  const sync = async () => {
    await loadUnread()
    router.refresh()
  }

  useChannel(userChannel(userId), sync)

  const onMount = useEffectEvent(loadUnread)
  const onPoll = useEffectEvent(sync)

  useEffect(() => {
    void onMount()

    // Covers realtime outages; shorter than a volunteer offer stays open.
    const interval = setInterval(() => void onPoll(), POLL_MS)
    const clear = () => {
      previous.current = 0
      setUnread(0)
    }
    window.addEventListener(READ_EVENT, clear)

    return () => {
      clearInterval(interval)
      window.removeEventListener(READ_EVENT, clear)
    }
  }, [])

  return (
    <span className="relative inline-flex">
      <ButtonLink
        href="/notifications"
        variant="ghost"
        size="icon"
        aria-label={`Notifications, ${unread} unread`}
      >
        <BellIcon weight={unread > 0 ? "fill" : "regular"} />
      </ButtonLink>
      {unread > 0 ? (
        <Badge variant="warning" className="pointer-events-none absolute -top-0.5 -right-0.5 h-5 px-1.5">
          {unread > 9 ? "9+" : unread}
        </Badge>
      ) : null}
    </span>
  )
}
