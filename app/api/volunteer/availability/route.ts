import { parseBody, userRoute } from "@/lib/api"
import { db } from "@/lib/db"
import { availabilitySchema } from "@/lib/validation"

export const PATCH = userRoute("VOLUNTEER", async ({ request, user }) => {
  const input = await parseBody(request, availabilitySchema)

  await db.volunteerProfile.update({
    where: { userId: user.id },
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
