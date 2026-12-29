import { Prisma } from "@prisma/client"
import { hash } from "bcryptjs"

import { ApiError } from "@/lib/api-error"
import { db } from "@/lib/db"
import type { RegisterInput } from "@/lib/validation"

export async function register(input: RegisterInput) {
  try {
    await db.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash: await hash(input.password, 10),
        role: input.role,
        ngoProfile: input.role === "NGO" ? { create: input.profile } : undefined,
        volunteerProfile:
          input.role === "VOLUNTEER" ? { create: input.profile } : undefined,
      },
    })
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ApiError(409, "That email is already registered.")
    }

    throw error
  }
}
