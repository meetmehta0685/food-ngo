import { WarningCircleIcon } from "@phosphor-icons/react"

export function ErrorAlert({ message }: { message: string | null }) {
  return message ? (
    <p
      role="alert"
      className="bg-card text-destructive flex items-start gap-2 rounded-lg border px-3 py-2 text-sm/relaxed font-medium"
    >
      <WarningCircleIcon className="mt-1 size-3.5 shrink-0" />
      {message}
    </p>
  ) : null
}
