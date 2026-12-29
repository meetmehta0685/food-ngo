import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient, type Prisma } from "@prisma/client"

export type Tx = Prisma.TransactionClient

const globalForPrisma = globalThis as { prisma?: PrismaClient }

const connectionString =
  process.env.POSTGRES_PRISMA_URL || process.env.DATABASE_URL

if (!connectionString) {
  throw new Error("Set POSTGRES_PRISMA_URL or DATABASE_URL.")
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({ adapter: new PrismaPg({ connectionString }) })

// Hot reloads re-evaluate this module; reuse the pool instead of leaking one.
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db
}
