import type { Role } from "@prisma/client"
import { after, NextResponse } from "next/server"
import type { z } from "zod"

import { ApiError } from "@/lib/api-error"
import { getUser, type SessionUser } from "@/lib/auth/session"
import { reassignExpiredOffers } from "@/lib/rescue/service"

// Next resolves params to undefined for routes without a dynamic segment.
type RouteContext = { params: Promise<{ id?: string } | undefined> }

/** Turns a handler's return value into JSON and its errors into `{ error }`. */
export function publicRoute(
  handler: (request: Request, id: string) => Promise<unknown>,
) {
  return async (request: Request, context: RouteContext) => {
    const { id = "" } = (await context.params) ?? {}

    try {
      return NextResponse.json((await handler(request, id)) ?? null)
    } catch (error) {
      if (error instanceof ApiError) {
        return NextResponse.json(
          { error: error.message },
          { status: error.status },
        )
      }

      console.error(`${request.method} ${new URL(request.url).pathname}`, error)
      return NextResponse.json(
        { error: "Something went wrong. Try again." },
        { status: 500 },
      )
    }
  }
}

/** A route for signed-in users, optionally limited to one role. */
export function userRoute(
  role: Role | null,
  handler: (input: {
    request: Request
    id: string
    user: SessionUser
  }) => Promise<unknown>,
) {
  return publicRoute(async (request, id) => {
    const user = await getUser()

    if (!user) {
      throw new ApiError(401, "Sign in to continue.")
    }

    if (role && user.role !== role) {
      throw new ApiError(403, "Your account cannot do this.")
    }

    // Serverless hosts have no worker, so traffic drives offer expiry.
    after(reassignExpiredOffers)

    return handler({ request, id, user })
  })
}

export async function parseBody<T extends z.ZodType>(
  request: Request,
  schema: T,
): Promise<z.output<T>> {
  const parsed = schema.safeParse(await request.json().catch(() => null))

  if (!parsed.success) {
    throw new ApiError(400, parsed.error.issues[0].message)
  }

  return parsed.data
}
