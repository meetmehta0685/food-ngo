import { compare } from "bcryptjs"
import type { NextAuthOptions } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"

import { db } from "@/lib/db"
import { signInSchema } from "@/lib/validation"

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  pages: { signIn: "/sign-in" },
  providers: [
    CredentialsProvider({
      credentials: { email: {}, password: {} },
      async authorize(credentials) {
        const parsed = signInSchema.safeParse(credentials)

        if (!parsed.success) {
          return null
        }

        const user = await db.user.findUnique({
          where: { email: parsed.data.email },
        })

        if (!user || !(await compare(parsed.data.password, user.passwordHash))) {
          return null
        }

        return { id: user.id, name: user.name, role: user.role }
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      return user ? { ...token, name: user.name, role: user.role } : token
    },
    session({ session, token }) {
      return {
        ...session,
        user: { id: token.sub, name: token.name, role: token.role },
      }
    },
  },
}
