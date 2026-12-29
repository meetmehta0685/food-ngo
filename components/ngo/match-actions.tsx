"use client"

import { CheckIcon, XIcon } from "@phosphor-icons/react"
import { useRouter } from "next/navigation"

import { ActionButton } from "@/components/action-button"
import { ErrorAlert } from "@/components/error-alert"
import { api } from "@/lib/api-client"
import { useAction } from "@/lib/use-action"

export function MatchActions({ matchId }: { matchId: string }) {
  const router = useRouter()
  const { pending, error, run } = useAction()

  const respond = (decision: "ACCEPT" | "DECLINE") =>
    run(async () => {
      const { donationId } = await api<{ donationId: string }>(
        "POST",
        `/api/matches/${matchId}/respond`,
        { decision },
      )

      return decision === "ACCEPT"
        ? () => router.push(`/ngo/deliveries/${donationId}`)
        : () => router.refresh()
    })

  return (
    <div className="flex flex-col gap-2 sm:w-44">
      <ActionButton icon={CheckIcon} pending={pending} onClick={() => respond("ACCEPT")}>
        Accept rescue
      </ActionButton>
      <ActionButton icon={XIcon} pending={pending} variant="ghost" onClick={() => respond("DECLINE")}>
        Decline
      </ActionButton>
      <ErrorAlert message={error} />
    </div>
  )
}
