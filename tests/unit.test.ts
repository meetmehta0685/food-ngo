import { describe, expect, it } from "vitest"

import { formatDateTime } from "@/lib/format-date"
import { haversineKm } from "@/lib/geo"
import { rankInRange } from "@/lib/matching"
import { DWELL_MS, evaluateGeofence, MAX_ACCURACY_METERS } from "@/lib/rescue/geofence"
import { generatePickupOtp, verifyPickupOtp } from "@/lib/rescue/otp"
import { enumLabel } from "@/lib/status"
import { donationSchema, registerSchema } from "@/lib/validation"

const mumbai = { lat: 19.076, lng: 72.8777 }

describe("distance and ranking", () => {
  it("measures great-circle distance", () => {
    expect(haversineKm(mumbai, { lat: 18.5204, lng: 73.8567 })).toBeCloseTo(120, 0)
  })

  it("orders candidates by distance and drops those out of their own range", () => {
    const candidate = (userId: string, north: number, serviceRadiusKm: number) => ({
      userId,
      lat: mumbai.lat + north,
      lng: mumbai.lng,
      serviceRadiusKm,
    })

    expect(
      rankInRange(mumbai, [
        candidate("far", 0.05, 10),
        candidate("near", 0.01, 10),
        candidate("out-of-range", 0.05, 1),
      ]).map(({ userId }) => userId),
    ).toEqual(["near", "far"])
  })
})

describe("geofence", () => {
  const now = new Date()
  const inside = { ...mumbai, accuracy: 10 }
  const evaluate = (
    position: typeof inside,
    enteredAt: Date | null = new Date(now.getTime() - DWELL_MS),
  ) => evaluateGeofence({ position, target: mumbai, enteredAt, now })

  it("starts timing on the first fix inside", () => {
    expect(evaluate(inside, null)).toEqual({ arrived: false, enteredAt: now })
  })

  it("arrives after dwelling inside", () => {
    expect(evaluate(inside).arrived).toBe(true)
  })

  it("resets the timer on leaving", () => {
    expect(evaluate({ ...inside, lat: mumbai.lat + 0.01 })).toEqual({
      arrived: false,
      enteredAt: null,
    })
  })

  it("ignores inaccurate fixes without resetting the timer", () => {
    const enteredAt = new Date(now.getTime() - DWELL_MS)
    expect(evaluate({ ...inside, accuracy: MAX_ACCURACY_METERS + 1 })).toEqual({
      arrived: false,
      enteredAt,
    })
  })
})

it("accepts a pickup code only for its own assignment", () => {
  const { code, hash } = generatePickupOtp("a")

  expect(code).toMatch(/^\d{6}$/)
  expect(verifyPickupOtp("a", code, hash)).toBe(true)
  expect(verifyPickupOtp("b", code, hash)).toBe(false)
})

describe("validation", () => {
  const donation = {
    ...mumbai,
    foodType: "Rice",
    quantity: "5 trays",
    servesCount: 20,
    estimatedWeightKg: 5,
    address: "12 Hill Road",
    pickupBy: new Date(Date.now() + 60_000).toISOString(),
    notes: " ",
  }

  it("parses a donation", () => {
    expect(donationSchema.parse(donation)).toMatchObject({
      notes: null,
      pickupBy: new Date(donation.pickupBy),
    })
  })

  it.each([
    ["a deadline in the past", { pickupBy: new Date(0).toISOString() }],
    ["a deadline without a time zone", { pickupBy: "2999-01-01T10:00" }],
    ["fractional portions", { servesCount: 1.5 }],
    ["a missing location", { lat: undefined }],
  ])("rejects %s", (_, change) => {
    expect(donationSchema.safeParse({ ...donation, ...change }).success).toBe(false)
  })

  it("normalises emails and requires a profile for NGOs", () => {
    const account = { name: "Asha", email: " ASHA@Example.com ", password: "password" }

    expect(registerSchema.parse({ ...account, role: "DONOR" }).email).toBe("asha@example.com")
    expect(registerSchema.safeParse({ ...account, role: "NGO" }).success).toBe(false)
  })
})

it("formats dates in Indian time whatever the server's zone", () => {
  expect(formatDateTime(new Date("2026-01-01T20:00:00Z"))).toMatch(/2 Jan 2026.*1:30/)
})

it("labels statuses", () => {
  expect(enumLabel("ARRIVED_AT_NGO")).toBe("Arrived at NGO")
})
