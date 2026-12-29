import type { Role } from "@prisma/client"
import { getServerSession, type Session } from "next-auth"
import { redirect } from "next/navigation"

import { authOptions } from "@/lib/auth/options"
import { roleHome } from "@/lib/auth/roles"

export type SessionUser = Session["user"]

export async function getUser(): Promise<SessionUser | null> {
  const session = await getServerSession(authOptions)
  return session?.user ?? null
}

/** Page guard: sends visitors to sign-in and other roles to their own home. */
export async function requireUser(role?: Role) {
  const user = await getUser()

  if (!user) {
    redirect("/sign-in")
  }

  if (role && user.role !== role) {
    redirect(roleHome[user.role])
  }

  return user
}

/** Sends signed-in users away from the sign-in and sign-up pages. */
export async function redirectIfSignedIn() {
  const user = await getUser()

  if (user) {
    redirect(roleHome[user.role])
  }
}
