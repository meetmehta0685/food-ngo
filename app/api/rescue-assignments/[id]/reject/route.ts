import { userRoute } from "@/lib/api"
import { rejectOffer } from "@/lib/rescue/service"

export const POST = userRoute("VOLUNTEER", ({ id, user }) =>
  rejectOffer(id, user.id),
)
