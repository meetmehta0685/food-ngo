import type { ReactNode } from "react"

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string
  description: string
  actions?: ReactNode
}) {
  return (
    <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 flex-col gap-3">
        <h1 className="text-4xl sm:text-5xl">{title}</h1>
        <p className="text-muted-foreground max-w-2xl text-lg leading-relaxed">{description}</p>
      </div>
      {actions}
    </header>
  )
}
