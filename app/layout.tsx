import type { Metadata } from "next"
import { Eczar, Mukta } from "next/font/google"
import type { ReactNode } from "react"
import { Toaster } from "sonner"

import { Footer } from "@/components/layout/footer"
import { Main } from "@/components/layout/main"
import { TopNav } from "@/components/layout/top-nav"
import { getUser } from "@/lib/auth/session"

import "./globals.css"

const mukta = Mukta({
  variable: "--font-sans-family",
  subsets: ["latin", "devanagari"],
  weight: ["400", "500", "600", "700"],
})

const eczar = Eczar({
  variable: "--font-display-family",
  subsets: ["latin", "devanagari"],
  weight: "600",
})

export const metadata: Metadata = {
  title: { default: "Food Rescue Network", template: "%s · Food Rescue Network" },
  description:
    "Connects surplus food with nearby NGOs and volunteer drivers while the pickup window is still open.",
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getUser()

  return (
    <html
      lang="en"
      className={`${mukta.variable} ${eczar.variable} scroll-smooth`}
      data-scroll-behavior="smooth"
    >
      <body className="flex min-h-screen flex-col antialiased">
        <TopNav user={user} />
        <Main>{children}</Main>
        {user ? null : <Footer />}
        <Toaster position="top-right" />
      </body>
    </html>
  )
}
