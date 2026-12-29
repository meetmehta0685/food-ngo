import { parseBody, userRoute } from "@/lib/api"
import { advanceSelfPickup } from "@/lib/donations/service"
import { selfPickupSchema } from "@/lib/validation"

export const PATCH = userRoute("NGO", async ({ request, id, user }) =>
  advanceSelfPickup(id, user.id, await parseBody(request, selfPickupSchema)),
)
