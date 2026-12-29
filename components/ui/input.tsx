import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

const control =
  "bg-card border-input hover:border-foreground/70 focus-visible:border-ring focus-visible:ring-ring placeholder:text-muted-foreground w-full min-w-0 rounded-md border px-3 text-base font-normal transition-colors outline-none focus-visible:ring-2 sm:text-sm"

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(control, "h-11 sm:h-10", className)} {...props} />
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(control, "h-11 sm:h-10", className)} {...props} />
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(control, "field-sizing-content min-h-24 resize-none py-2.5", className)}
      {...props}
    />
  )
}
