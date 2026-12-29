"use client"

import { ArrowRightIcon } from "@phosphor-icons/react"
import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import type { FormEvent } from "react"

import { ActionButton } from "@/components/action-button"
import { ErrorAlert } from "@/components/error-alert"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useAction } from "@/lib/use-action"

export function SignInForm() {
  const router = useRouter()
  const { pending, error, run } = useAction()

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)

    run(async () => {
      const result = await signIn("credentials", {
        email: form.get("email"),
        password: form.get("password"),
        redirect: false,
      })

      if (!result?.ok) {
        throw new Error(
          result?.error === "CredentialsSignin"
            ? "Invalid email or password."
            : "Sign in is unavailable right now. Try again in a moment.",
        )
      }

      // The page sees the new session and redirects to the user's home.
      return () => router.refresh()
    })
  }

  // Without method="post", submitting before hydration puts the password in the URL.
  return (
    <form method="post" onSubmit={submit} className="flex flex-col gap-5">
      <Field label="Email address">
        <Input name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label="Password">
        <Input name="password" type="password" autoComplete="current-password" required />
      </Field>
      <ErrorAlert message={error} />
      <ActionButton type="submit" size="lg" icon={ArrowRightIcon} pending={pending}>
        Sign in
      </ActionButton>
    </form>
  )
}
