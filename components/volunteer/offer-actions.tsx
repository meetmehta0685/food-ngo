"use client"

import { ArrowRightIcon, XIcon } from "@phosphor-icons/react"
import { useRouter } from "next/navigation"

import { ActionButton } from "@/components/action-button"
import { ErrorAlert } from "@/components/error-alert"
import { api } from "@/lib/api-client"
import { useAction } from "@/lib/use-action"

export function OfferActions({ assignmentId }: { assignmentId: string }) {
  const router = useRouter()
  const { pending, error, run } = useAction()

  const respond = (decision: "accept" | "reject") =>
    run(async () => {
      await api("POST", `/api/rescue-assignments/${assignmentId}/${decision}`)
      return () => router.refresh()
    })

  return (
    <>
      <div className="flex gap-2">
        <ActionButton icon={ArrowRightIcon} pending={pending} onClick={() => respond("accept")}>
          Accept rescue
        </ActionButton>
        <ActionButton icon={XIcon} pending={pending} variant="ghost" onClick={() => respond("reject")}>
          Decline
        </ActionButton>
      </div>
      <ErrorAlert message={error} />
    </>
  )
}
