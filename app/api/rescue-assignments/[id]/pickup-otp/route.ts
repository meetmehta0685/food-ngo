import { userRoute } from "@/lib/api"
import { createPickupOtp } from "@/lib/rescue/service"

export const POST = userRoute("DONOR", ({ id, user }) =>
  createPickupOtp(id, user.id),
)
