"use client"

import { usePathname } from "next/navigation"
import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

/** The page container; only the landing page runs full-bleed. */
export function Main({ children }: { children: ReactNode }) {
  return (
    <main
      className={cn(
        "flex-1",
        usePathname() !== "/" && "mx-auto w-full max-w-6xl px-4 pt-8 pb-16 sm:px-8 sm:pt-12",
      )}
    >
      {children}
    </main>
  )
}
