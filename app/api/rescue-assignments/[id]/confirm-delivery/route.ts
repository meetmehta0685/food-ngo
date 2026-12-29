import { userRoute } from "@/lib/api"
import { confirmDelivery } from "@/lib/rescue/service"

export const POST = userRoute("NGO", ({ id, user }) =>
  confirmDelivery(id, user.id),
)
