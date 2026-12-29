import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

const variants = {
  outline: "border-foreground/25",
  secondary: "bg-secondary text-secondary-foreground border-transparent",
  destructive: "bg-destructive/10 text-destructive border-transparent",
  success: "bg-success text-success-foreground border-transparent",
  warning: "bg-warning text-warning-foreground border-transparent",
}

export function Badge({
  variant = "outline",
  className,
  ...props
}: ComponentProps<"span"> & { variant?: keyof typeof variants }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 w-fit shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold whitespace-nowrap tabular-nums",
        variants[variant],
        className,
      )}
      {...props}
    />
  )
}
