"use client"

import { ShieldCheckIcon } from "@phosphor-icons/react"
import { useRouter } from "next/navigation"
import type { FormEvent } from "react"

import { ActionButton } from "@/components/action-button"
import { ErrorAlert } from "@/components/error-alert"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api-client"
import { useAction } from "@/lib/use-action"

export function PickupVerification({ assignmentId }: { assignmentId: string }) {
  const router = useRouter()
  const { pending, error, run } = useAction()

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const code = new FormData(event.currentTarget).get("code")

    run(async () => {
      await api("POST", `/api/rescue-assignments/${assignmentId}/verify-pickup-otp`, { code })
      return () => router.refresh()
    })
  }

  return (
    <form method="post" onSubmit={submit} className="flex flex-col gap-3 border-t pt-5">
      <Field label="Six-digit code from the donor">
        <Input
          name="code"
          inputMode="numeric"
          autoComplete="off"
          pattern="\d{6}"
          maxLength={6}
          placeholder="000000"
          className="tabular"
          required
        />
      </Field>
      <ActionButton type="submit" icon={ShieldCheckIcon} pending={pending}>
        Confirm pickup
      </ActionButton>
      <ErrorAlert message={error} />
    </form>
  )
}
