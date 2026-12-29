import Link from "next/link"
import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

export function AuthCard({
  title,
  description,
  footer,
  className,
  children,
}: {
  title: string
  description: string
  footer: { text: string; href: string; link: string }
  className?: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-6 py-8">
      <section
        className={cn(
          "bg-card flex w-full flex-col gap-7 rounded-lg border px-6 py-8 shadow-[0_24px_48px_-28px_color-mix(in_oklch,var(--foreground)_35%,transparent)] sm:px-8",
          className,
        )}
      >
        <header className="flex flex-col gap-2">
          <h1 className="text-4xl">{title}</h1>
          <p className="text-muted-foreground">{description}</p>
        </header>
        {children}
      </section>
      <p className="text-muted-foreground">
        {footer.text}{" "}
        <Link href={footer.href} className="text-primary font-semibold underline underline-offset-4">
          {footer.link}
        </Link>
      </p>
    </div>
  )
}
