import { parseBody, userRoute } from "@/lib/api"
import { verifyPickup } from "@/lib/rescue/service"
import { otpSchema } from "@/lib/validation"

export const POST = userRoute("VOLUNTEER", async ({ request, id, user }) => {
  const { code } = await parseBody(request, otpSchema)
  return verifyPickup(id, user.id, code)
})
