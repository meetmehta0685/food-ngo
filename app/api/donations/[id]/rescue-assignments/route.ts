import { userRoute } from "@/lib/api"
import { requestVolunteer } from "@/lib/rescue/service"

export const POST = userRoute("NGO", ({ id, user }) =>
  requestVolunteer(id, user.id),
)
