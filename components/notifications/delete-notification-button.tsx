"use client"

import { TrashIcon } from "@phosphor-icons/react"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { api } from "@/lib/api-client"
import { useAction } from "@/lib/use-action"

export function DeleteNotificationButton({ id, title }: { id: string; title: string }) {
  const router = useRouter()
  const { pending, error, run } = useAction()

  useEffect(() => {
    if (error) toast.error(error)
  }, [error])

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={`Delete notification: ${title}`}
      disabled={pending}
      onClick={() =>
        run(async () => {
          await api("DELETE", `/api/notifications/${id}`)
          return () => router.refresh()
        })
      }
    >
      <TrashIcon />
    </Button>
  )
}
