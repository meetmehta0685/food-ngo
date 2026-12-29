import { userRoute } from "@/lib/api"
import { releaseVolunteer } from "@/lib/rescue/service"

export const POST = userRoute("NGO", ({ id, user }) =>
  releaseVolunteer(id, user.id),
)
