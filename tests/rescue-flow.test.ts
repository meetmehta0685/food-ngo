import type { RescueAssignmentStatus } from "@prisma/client"
import { afterAll, beforeEach, describe, expect, it } from "vitest"

import { db } from "@/lib/db"
import { advanceSelfPickup, createDonation, respondToMatch } from "@/lib/donations/service"
import { DWELL_MS } from "@/lib/rescue/geofence"
import {
  acceptOffer,
  confirmDelivery,
  createPickupOtp,
  reassignExpiredOffers,
  recordLocation,
  releaseVolunteer,
  rejectOffer,
  requestVolunteer,
  verifyPickup,
} from "@/lib/rescue/service"

const pickup = { lat: 19.076, lng: 72.8777 }
const ngoPoint = { lat: 19.09, lng: 72.8777 }

const user = (id: string, role: "DONOR" | "NGO" | "VOLUNTEER") => ({
  id,
  name: id,
  email: `${id}@example.com`,
  passwordHash: "-",
  role,
})

const addNgo = (id: string, north = 0.014) =>
  db.user.create({
    data: {
      ...user(id, "NGO"),
      ngoProfile: {
        create: {
          orgName: id,
          phone: "12345678",
          address: "NGO address",
          lat: pickup.lat + north,
          lng: pickup.lng,
          serviceRadiusKm: 15,
        },
      },
    },
  })

const addVolunteer = (id: string, north: number) =>
  db.user.create({
    data: {
      ...user(id, "VOLUNTEER"),
      volunteerProfile: {
        create: {
          phone: "12345678",
          vehicleType: "CAR",
          capacityKg: 50,
          serviceRadiusKm: 10,
          isAvailable: true,
          currentLat: pickup.lat + north,
          currentLng: pickup.lng,
          lastLocationAt: new Date(),
        },
      },
    },
  })

const donate = async () => {
  const { donationId } = await createDonation("donor", {
    ...pickup,
    foodType: "Rice",
    quantity: "5 trays",
    servesCount: 20,
    estimatedWeightKg: 5,
    address: "12 Hill Road",
    pickupBy: new Date(Date.now() + 3_600_000),
    notes: null,
  })
  return donationId
}

const donationStatus = async (id: string) =>
  (await db.donation.findUniqueOrThrow({ where: { id } })).status

const respond = async (donationId: string, ngoUserId: string, decision: "ACCEPT" | "DECLINE") => {
  const match = await db.ngoMatchCandidate.findUniqueOrThrow({
    where: { donationId_ngoUserId: { donationId, ngoUserId } },
  })
  return respondToMatch(match.id, ngoUserId, decision)
}

const latestAssignment = (donationId: string) =>
  db.rescueAssignment.findFirstOrThrow({
    where: { donationId },
    orderBy: { createdAt: "desc" },
  })

/** An accepted donation whose assignment, held by "near", is in `status`. */
const rescueIn = async (status: RescueAssignmentStatus) => {
  await addNgo("ngo")
  await addVolunteer("near", 0.01)
  const donationId = await donate()
  await respond(donationId, "ngo", "ACCEPT")
  const { id } = await latestAssignment(donationId)
  await db.rescueAssignment.update({ where: { id }, data: { status } })
  return { id, donationId }
}

const outcomes = (results: PromiseSettledResult<unknown>[]) =>
  results.map(({ status }) => status).sort()

describe.skipIf(!process.env.TEST_DATABASE_URL)("rescue flow", () => {
  beforeEach(async () => {
    await db.$executeRaw`TRUNCATE "User" CASCADE`
    await db.user.create({ data: user("donor", "DONOR") })
  })

  afterAll(() => db.$disconnect())

  it("carries a donation from report to delivery", async () => {
    await addNgo("ngo")
    await addVolunteer("near", 0.01)
    const donationId = await donate()
    expect(await donationStatus(donationId)).toBe("NOTIFIED")

    await respond(donationId, "ngo", "ACCEPT")
    const { id } = await latestAssignment(donationId)
    await acceptOffer(id, "near")
    expect(await donationStatus(donationId)).toBe("PICKUP_IN_PROGRESS")

    const travelTo = async (point: typeof pickup) => {
      await recordLocation(id, "near", { ...point, accuracy: 10 })
      await db.rescueAssignment.update({
        where: { id },
        data: { geofenceEnteredAt: new Date(Date.now() - DWELL_MS) },
      })
      return recordLocation(id, "near", { ...point, accuracy: 10 })
    }

    expect(await travelTo(pickup)).toEqual({ status: "ARRIVED_AT_PICKUP" })
    const { code } = await createPickupOtp(id, "donor")
    await verifyPickup(id, "near", code)
    expect(await donationStatus(donationId)).toBe("PICKED_UP")

    expect(await travelTo(ngoPoint)).toEqual({ status: "ARRIVED_AT_NGO" })
    await confirmDelivery(id, "ngo")
    expect(await donationStatus(donationId)).toBe("DELIVERED")
    expect((await latestAssignment(donationId)).status).toBe("DELIVERED")
  })

  it("gives the donation to only one of two NGOs accepting at once", async () => {
    await addNgo("ngo-a")
    await addNgo("ngo-b")
    const donationId = await donate()

    const results = await Promise.allSettled([
      respond(donationId, "ngo-a", "ACCEPT"),
      respond(donationId, "ngo-b", "ACCEPT"),
    ])

    expect(outcomes(results)).toEqual(["fulfilled", "rejected"])
  })

  it("replaces each NGO that declines, then gives up when none are left", async () => {
    for (const [index, id] of ["a", "b", "c", "d", "e"].entries()) {
      await addNgo(id, 0.01 * (index + 1))
    }
    const donationId = await donate()
    const asked = async () =>
      (await db.ngoMatchCandidate.findMany({ where: { state: "PENDING" } }))
        .map(({ ngoUserId }) => ngoUserId)
        .sort()

    expect(await asked()).toEqual(["a", "b", "c"])
    await respond(donationId, "a", "DECLINE")
    expect(await asked()).toEqual(["b", "c", "d"])

    // All at once: the last one must notice that nobody is left.
    await respond(donationId, "b", "DECLINE")
    const matches = await db.ngoMatchCandidate.findMany({ where: { state: "PENDING" } })
    await Promise.all(matches.map(({ id, ngoUserId }) => respondToMatch(id, ngoUserId, "DECLINE")))

    expect(await donationStatus(donationId)).toBe("REPORTED")
    expect(
      await db.notification.count({ where: { userId: "donor", title: "No NGO available" } }),
    ).toBe(1)
  })

  it("refuses any answer after the pickup deadline", async () => {
    await addNgo("ngo")
    const donationId = await donate()
    await db.donation.update({ where: { id: donationId }, data: { pickupBy: new Date(0) } })

    for (const decision of ["ACCEPT", "DECLINE"] as const) {
      await expect(respond(donationId, "ngo", decision)).rejects.toThrow("deadline has passed")
    }
  })

  it("passes rejected and expired offers to the next nearest volunteer", async () => {
    await addNgo("ngo")
    for (const [index, id] of ["near", "middle", "far"].entries()) {
      await addVolunteer(id, 0.01 * (index + 1))
    }
    const donationId = await donate()
    await respond(donationId, "ngo", "ACCEPT")

    const first = await latestAssignment(donationId)
    expect(first.volunteerId).toBe("near")
    await rejectOffer(first.id, "near")

    const second = await latestAssignment(donationId)
    expect(second.volunteerId).toBe("middle")
    await db.rescueAssignment.update({
      where: { id: second.id },
      data: { offerExpiresAt: new Date(0) },
    })
    await expect(acceptOffer(second.id, "middle")).rejects.toThrow("no longer open")

    // Several requests may notice the same expired offer.
    await Promise.all([reassignExpiredOffers(), reassignExpiredOffers()])
    expect((await latestAssignment(donationId)).volunteerId).toBe("far")
    expect(await db.rescueAssignment.count()).toBe(3)
  })

  it("stops offering a donation once its pickup deadline passes", async () => {
    const { id, donationId } = await rescueIn("OFFERED")
    await addVolunteer("far", 0.02)
    await db.donation.update({ where: { id: donationId }, data: { pickupBy: new Date(0) } })
    await db.rescueAssignment.update({ where: { id }, data: { offerExpiresAt: new Date(0) } })

    await reassignExpiredOffers()

    expect(await db.rescueAssignment.count()).toBe(1)
    await expect(requestVolunteer(donationId, "ngo")).rejects.toThrow("deadline has passed")
  })

  it("swaps volunteers when two offers expire together", async () => {
    await addNgo("ngo")
    await addVolunteer("one", 0.01)
    await addVolunteer("two", 0.02)
    for (const id of [await donate(), await donate()]) await respond(id, "ngo", "ACCEPT")
    await db.rescueAssignment.updateMany({ data: { offerExpiresAt: new Date(0) } })

    await reassignExpiredOffers()

    expect(await db.rescueAssignment.count({ where: { status: "OFFERED" } })).toBe(2)
  })

  it("lets the NGO release a volunteer until the food is collected", async () => {
    const { id, donationId } = await rescueIn("ARRIVED_AT_PICKUP")
    await releaseVolunteer(id, "ngo")
    expect(await donationStatus(donationId)).toBe("ACCEPTED")

    await addVolunteer("far", 0.02)
    await requestVolunteer(donationId, "ngo")
    const { id: nextId } = await latestAssignment(donationId)
    await db.rescueAssignment.update({ where: { id: nextId }, data: { status: "EN_ROUTE_TO_NGO" } })
    await expect(releaseVolunteer(nextId, "ngo")).rejects.toThrow("no longer be released")

    // Receipt does not depend on GPS.
    await confirmDelivery(nextId, "ngo")
    expect(await donationStatus(donationId)).toBe("DELIVERED")
  })

  it("never offers one volunteer two donations at once", async () => {
    await addNgo("ngo")
    await addVolunteer("near", 0.01)
    const donations = [await donate(), await donate()]

    await Promise.all(donations.map((id) => respond(id, "ngo", "ACCEPT")))

    expect(await db.rescueAssignment.count()).toBe(1)
    expect(
      await db.notification.count({ where: { userId: "ngo", title: "No volunteer available" } }),
    ).toBe(1)
  })

  it("locks a pickup code after five wrong attempts, even in parallel", async () => {
    const { id, donationId } = await rescueIn("ARRIVED_AT_PICKUP")
    const { code } = await createPickupOtp(id, "donor")
    const wrong = code === "000000" ? "000001" : "000000"

    await Promise.allSettled(Array.from({ length: 8 }, () => verifyPickup(id, "near", wrong)))
    expect((await latestAssignment(donationId)).pickupOtpAttempts).toBe(5)
    await expect(verifyPickup(id, "near", code)).rejects.toThrow("generate a new code")

    const next = await createPickupOtp(id, "donor")
    await verifyPickup(id, "near", next.code)
    expect(await donationStatus(donationId)).toBe("PICKED_UP")
  })

  it("keeps the pickup when a location report races the code", async () => {
    const { id, donationId } = await rescueIn("ARRIVED_AT_PICKUP")
    const { code } = await createPickupOtp(id, "donor")

    await Promise.all([
      verifyPickup(id, "near", code),
      recordLocation(id, "near", { ...pickup, accuracy: 10 }),
    ])

    expect((await latestAssignment(donationId)).status).toBe("EN_ROUTE_TO_NGO")
  })

  it("lets the NGO collect the food itself, but not alongside a volunteer", async () => {
    await addNgo("ngo")
    const donationId = await donate()
    await respond(donationId, "ngo", "ACCEPT")
    await expect(requestVolunteer(donationId, "ngo")).rejects.toThrow("No volunteer")

    await addVolunteer("near", 0.01)
    await requestVolunteer(donationId, "ngo")
    const collect = () => advanceSelfPickup(donationId, "ngo", { nextStatus: "PICKUP_IN_PROGRESS" })
    await expect(collect()).rejects.toThrow("already moved on")

    await rejectOffer((await latestAssignment(donationId)).id, "near")
    await collect()
    await advanceSelfPickup(donationId, "ngo", { nextStatus: "PICKED_UP", location: pickup })
    await advanceSelfPickup(donationId, "ngo", { nextStatus: "DELIVERED" })
    expect(await donationStatus(donationId)).toBe("DELIVERED")
  })

  it("hides rescues from everyone who is not part of them", async () => {
    const { id, donationId } = await rescueIn("ARRIVED_AT_PICKUP")

    const { id: matchId } = await db.ngoMatchCandidate.findFirstOrThrow()
    const attempts = [
      acceptOffer(id, "someone"),
      rejectOffer(id, "someone"),
      recordLocation(id, "someone", { ...pickup, accuracy: 10 }),
      createPickupOtp(id, "someone"),
      verifyPickup(id, "someone", "000000"),
      releaseVolunteer(id, "someone"),
      confirmDelivery(id, "someone"),
      requestVolunteer(donationId, "someone"),
      advanceSelfPickup(donationId, "someone", { nextStatus: "PICKUP_IN_PROGRESS" }),
      respondToMatch(matchId, "someone", "ACCEPT"),
    ]

    for (const attempt of await Promise.allSettled(attempts)) {
      expect(attempt).toMatchObject({ reason: { status: 404 } })
    }
  })
})
