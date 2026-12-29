import { parseBody, userRoute } from "@/lib/api"
import { db } from "@/lib/db"
import { activeRescueStatuses } from "@/lib/status"
import { availabilitySchema } from "@/lib/validation"

export const PATCH = userRoute("VOLUNTEER", async ({ request, user }) => {
  const input = await parseBody(request, availabilitySchema)

  // A location refresh that arrives after accepting a rescue must not put the
  // volunteer back on duty.
  await db.volunteerProfile.updateMany({
    where: {
      userId: user.id,
      assignments: input.isAvailable
        ? { none: { status: { in: activeRescueStatuses } } }
        : undefined,
    },
    data: input.isAvailable
      ? {
          isAvailable: true,
          currentLat: input.lat,
          currentLng: input.lng,
          lastLocationAt: new Date(),
        }
      : { isAvailable: false },
  })
})
