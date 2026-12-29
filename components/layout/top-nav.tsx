"use client"

import { BuildingsIcon, HandHeartIcon, ListIcon, SignOutIcon, TruckIcon } from "@phosphor-icons/react"
import { signOut } from "next-auth/react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"

import { KolamMark } from "@/components/kolam/kolam-mark"
import { NotificationBell } from "@/components/notifications/notification-bell"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { roleHome } from "@/lib/auth/roles"
import type { SessionUser } from "@/lib/auth/session"
import { cn } from "@/lib/utils"

const roles = {
  DONOR: {
    icon: HandHeartIcon,
    links: [
      { href: "/donor/requests", label: "My rescues" },
      { href: "/donor/new", label: "Report surplus" },
    ],
  },
  NGO: {
    icon: BuildingsIcon,
    links: [
      { href: "/ngo/inbox", label: "Rescue inbox" },
      { href: "/ngo/deliveries", label: "Deliveries" },
    ],
  },
  VOLUNTEER: {
    icon: TruckIcon,
    links: [{ href: "/volunteer", label: "Rescues" }],
  },
}

export function TopNav({ user }: { user: SessionUser | null }) {
  const pathname = usePathname()
  const onLanding = pathname === "/"

  return (
    <header
      className={cn(
        "z-20",
        onLanding
          ? "bg-threshold text-threshold-foreground"
          : "bg-background/90 sticky top-0 border-b backdrop-blur-sm",
      )}
    >
      <div
        className={cn(
          "mx-auto flex items-center justify-between gap-4 px-4 sm:px-8",
          onLanding ? "max-w-7xl py-5" : "max-w-6xl py-3",
        )}
      >
        <Link href="/" className="flex min-w-0 items-center gap-2.5">
          <KolamMark />
          <span className="font-display truncate text-lg leading-none sm:text-xl">
            Food Rescue Network
          </span>
        </Link>
        {user && !onLanding ? (
          <WorkspaceNav user={user} pathname={pathname} />
        ) : (
          <Link
            href={user ? roleHome[user.role] : pathname === "/sign-in" ? "/sign-up" : "/sign-in"}
            className="shrink-0 px-2 py-2 text-sm font-semibold hover:underline"
          >
            {user ? "Open workspace" : pathname === "/sign-in" ? "Create account" : "Sign in"}
          </Link>
        )}
      </div>
    </header>
  )
}

function WorkspaceNav({ user, pathname }: { user: SessionUser; pathname: string }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { icon: RoleIcon, links } = roles[user.role]
  const current = (href: string) => (pathname.startsWith(href) ? "page" : undefined)

  const identity = (
    <span className="flex items-center gap-2 text-sm font-medium">
      <RoleIcon weight="bold" className="text-muted-foreground size-4 shrink-0" />
      <span className="max-w-36 truncate">{user.name}</span>
    </span>
  )
  const signOutButton = (
    <Button variant="outline" size="sm" onClick={() => void signOut({ callbackUrl: "/" })}>
      <SignOutIcon />
      Sign out
    </Button>
  )

  return (
    <>
      <nav className="hidden gap-6 md:flex" aria-label="Workspace">
        {links.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={current(href)}
            className="text-muted-foreground hover:text-foreground aria-[current=page]:border-primary aria-[current=page]:text-foreground border-b-2 border-transparent py-2 text-sm font-semibold transition-colors"
          >
            {label}
          </Link>
        ))}
      </nav>
      <div className="flex items-center gap-2">
        <span className="hidden lg:block">{identity}</span>
        <NotificationBell userId={user.id} />
        <span className="hidden md:block">{signOutButton}</span>
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger
            render={<Button variant="ghost" size="icon" aria-label="Open navigation" className="md:hidden" />}
          >
            <ListIcon />
          </SheetTrigger>
          <SheetContent
            title={
              <>
                <KolamMark className="size-7" />
                Food Rescue Network
              </>
            }
          >
            <nav className="flex flex-col px-3 py-4" aria-label="Workspace">
              {links.map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={current(href)}
                  className="hover:bg-muted aria-[current=page]:text-primary rounded-md px-3 py-3 font-semibold"
                >
                  {label}
                </Link>
              ))}
            </nav>
            <div className="mx-6 flex flex-col items-start gap-4 border-t pt-5">
              {identity}
              {signOutButton}
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </>
  )
}
