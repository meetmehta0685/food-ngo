import { SpinnerGapIcon, type Icon } from "@phosphor-icons/react"
import type { ComponentProps } from "react"

import { Button } from "@/components/ui/button"

/** A button that disables itself and spins while its action is pending. */
export function ActionButton({
  icon: Icon,
  pending,
  children,
  ...props
}: ComponentProps<typeof Button> & { icon: Icon; pending: boolean }) {
  return (
    <Button disabled={pending} {...props}>
      {pending ? (
        <SpinnerGapIcon className="animate-spin" />
      ) : (
        <Icon />
      )}
      {children}
    </Button>
  )
}
