import { parseBody, userRoute } from "@/lib/api"
import { createDonation } from "@/lib/donations/service"
import { donationSchema } from "@/lib/validation"

export const POST = userRoute("DONOR", async ({ request, user }) =>
  createDonation(user.id, await parseBody(request, donationSchema)),
)
