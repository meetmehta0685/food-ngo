import { parseBody, userRoute } from "@/lib/api"
import { respondToMatch } from "@/lib/donations/service"
import { matchDecisionSchema } from "@/lib/validation"

export const POST = userRoute("NGO", async ({ request, id, user }) => {
  const { decision } = await parseBody(request, matchDecisionSchema)
  return respondToMatch(id, user.id, decision)
})
