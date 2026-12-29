import { userRoute } from "@/lib/api"
import { acceptOffer } from "@/lib/rescue/service"

export const POST = userRoute("VOLUNTEER", ({ id, user }) =>
  acceptOffer(id, user.id),
)
