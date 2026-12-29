"use client"

import { KeyIcon } from "@phosphor-icons/react"
import { useState } from "react"

import { ActionButton } from "@/components/action-button"
import { ErrorAlert } from "@/components/error-alert"
import { api } from "@/lib/api-client"
import { formatTime } from "@/lib/format-date"
import { useAction } from "@/lib/use-action"

export function PickupOtpCard({ assignmentId }: { assignmentId: string }) {
  const { pending, error, run } = useAction()
  const [otp, setOtp] = useState<{ code: string; expiresAt: string } | null>(null)

  const generate = () =>
    run(async () => {
      setOtp(await api("POST", `/api/rescue-assignments/${assignmentId}/pickup-otp`))
    })

  return (
    <section className="flex flex-col gap-4 border-y py-5">
      <div>
        <h3 className="text-xl">Your volunteer has arrived</h3>
        <p className="text-muted-foreground mt-1">
          Hand over the food, then tell the volunteer this six-digit code.
        </p>
      </div>
      <div role="status">
        {otp ? (
          <>
            <p className="font-display tabular text-5xl tracking-[0.18em]">{otp.code}</p>
            <p className="text-muted-foreground tabular mt-2">
              Valid until {formatTime(new Date(otp.expiresAt))}
            </p>
          </>
        ) : null}
      </div>
      <ActionButton
        icon={KeyIcon}
        pending={pending}
        variant={otp ? "outline" : "default"}
        onClick={generate}
      >
        {otp ? "Generate a new code" : "Generate pickup code"}
      </ActionButton>
      <ErrorAlert message={error} />
    </section>
  )
}
