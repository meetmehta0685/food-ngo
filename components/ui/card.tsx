import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

export function Card({ className, ...props }: ComponentProps<"section">) {
  return (
    <section
      className={cn(
        "bg-card flex h-fit flex-col gap-5 rounded-lg border p-5 text-sm/relaxed",
        className,
      )}
      {...props}
    />
  )
}

export function CardHeader({ title, description }: { title: string; description?: string }) {
  return (
    <header className="flex flex-col gap-1.5">
      <h2 className="text-xl leading-tight">{title}</h2>
      {description ? <p className="text-muted-foreground">{description}</p> : null}
    </header>
  )
}
