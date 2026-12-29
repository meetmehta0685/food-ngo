import type { ReactNode } from "react"

export function EmptyState({
  heading: Heading = "h2",
  title,
  description,
  children,
}: {
  heading?: "h1" | "h2"
  title: string
  description: string
  children?: ReactNode
}) {
  return (
    <div className="kolam-sheet flex min-h-60 flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-6 text-center">
      <Heading className="text-2xl">{title}</Heading>
      <p className="text-muted-foreground max-w-md">{description}</p>
      {children}
    </div>
  )
}
