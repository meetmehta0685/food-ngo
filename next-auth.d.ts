import type { Role } from "@prisma/client"

declare module "next-auth" {
  interface Session {
    user: { id: string; name: string; role: Role }
  }

  interface User {
    name: string
    role: Role
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    sub: string
    name: string
    role: Role
  }
}
