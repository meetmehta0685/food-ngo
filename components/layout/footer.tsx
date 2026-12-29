import Link from "next/link"

import { KolamMark } from "@/components/kolam/kolam-mark"

const links = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#roles", label: "Donors, NGOs and volunteers" },
]

export function Footer() {
  return (
    <footer className="bg-threshold text-threshold-foreground">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-12 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div className="flex items-center gap-3">
          <KolamMark className="size-10" />
          <p className="font-display text-2xl leading-none">Food Rescue Network</p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold" aria-label="Footer">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="text-threshold-muted hover:text-threshold-foreground transition-colors"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  )
}
