import { parseBody, userRoute } from "@/lib/api"
import { recordLocation } from "@/lib/rescue/service"
import { locationSchema } from "@/lib/validation"

export const POST = userRoute("VOLUNTEER", async ({ request, id, user }) =>
  recordLocation(id, user.id, await parseBody(request, locationSchema)),
)
