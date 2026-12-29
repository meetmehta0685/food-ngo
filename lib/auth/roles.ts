import type { Role } from "@prisma/client"

export const roleHome: Record<Role, string> = {
  DONOR: "/donor/requests",
  NGO: "/ngo/inbox",
  VOLUNTEER: "/volunteer",
}
