import { VehicleType } from "@prisma/client"
import { z } from "zod"

const text = (label: string, min: number, max: number) =>
  z
    .string(`${label} is required`)
    .trim()
    .min(min, min === 1 ? `${label} is required` : `${label} needs at least ${min} characters`)
    .max(max, `${label} can be at most ${max} characters`)

const number = (label: string, min: number, max: number) =>
  z
    .number(`${label} must be a number`)
    .min(min, `${label} must be at least ${min}`)
    .max(max, `${label} can be at most ${max}`)

const email = z
  .string("Email is required")
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email address"))

export const pointSchema = z.object({
  lat: number("Latitude", -90, 90),
  lng: number("Longitude", -180, 180),
})

const account = z.object({
  name: text("Name", 2, 100),
  email,
  // bcrypt ignores everything past 72 bytes.
  password: z
    .string("Password is required")
    .min(8, "Password needs at least 8 characters")
    .refine(
      (value) => new TextEncoder().encode(value).length <= 72,
      "Password is too long",
    ),
})

export const registerSchema = z.discriminatedUnion("role", [
  account.extend({ role: z.literal("DONOR") }),
  account.extend({
    role: z.literal("NGO"),
    profile: pointSchema.extend({
      orgName: text("Organisation name", 2, 120),
      phone: text("Phone", 8, 20),
      address: text("Address", 6, 255),
      serviceRadiusKm: number("Service radius", 1, 100),
    }),
  }),
  account.extend({
    role: z.literal("VOLUNTEER"),
    profile: z.object({
      phone: text("Phone", 8, 20),
      vehicleType: z.enum(VehicleType),
      capacityKg: number("Capacity", 1, 1000),
      serviceRadiusKm: number("Operating radius", 1, 100),
    }),
  }),
])

export const signInSchema = z.object({ email, password: z.string() })

export const donationSchema = pointSchema.extend({
  foodType: text("Food description", 2, 120),
  quantity: text("Quantity", 1, 120),
  servesCount: number("Portions", 1, 10_000).int("Portions must be a whole number"),
  estimatedWeightKg: number("Weight", 0.1, 1000),
  address: text("Address", 6, 255),
  pickupBy: z.iso
    .datetime("Choose a pickup deadline")
    .transform((value) => new Date(value))
    .refine((value) => value > new Date(), "Pickup deadline must be in the future"),
  notes: z
    .string()
    .trim()
    .max(600, "Notes can be at most 600 characters")
    .transform((value) => value || null),
})

export const selfPickupSchema = z.object({
  nextStatus: z.enum(["PICKUP_IN_PROGRESS", "PICKED_UP", "DELIVERED"]),
  location: pointSchema.optional(),
})

export const matchDecisionSchema = z.object({
  decision: z.enum(["ACCEPT", "DECLINE"]),
})

export const availabilitySchema = z.discriminatedUnion("isAvailable", [
  pointSchema.extend({ isAvailable: z.literal(true) }),
  z.object({ isAvailable: z.literal(false) }),
])

export const locationSchema = pointSchema.extend({
  accuracy: z.number().nonnegative(),
})

export const otpSchema = z.object({
  code: z.string().regex(/^\d{6}$/, "Enter the six-digit code"),
})

export type RegisterInput = z.output<typeof registerSchema>
export type DonationInput = z.output<typeof donationSchema>
export type SelfPickupInput = z.output<typeof selfPickupSchema>
export type LocationInput = z.output<typeof locationSchema>
