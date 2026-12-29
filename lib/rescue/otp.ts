import { createHmac, randomInt, timingSafeEqual } from "node:crypto"

function hash(assignmentId: string, code: string) {
  const secret = process.env.NEXTAUTH_SECRET

  if (!secret) {
    throw new Error("Set NEXTAUTH_SECRET.")
  }

  return createHmac("sha256", secret)
    .update(`pickup-otp:${assignmentId}:${code}`)
    .digest()
}

export function generatePickupOtp(assignmentId: string) {
  const code = randomInt(1_000_000).toString().padStart(6, "0")
  return { code, hash: hash(assignmentId, code).toString("hex") }
}

export function verifyPickupOtp(
  assignmentId: string,
  code: string,
  expectedHash: string,
) {
  return timingSafeEqual(
    hash(assignmentId, code),
    Buffer.from(expectedHash, "hex"),
  )
}
