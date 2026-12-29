import { parseBody, publicRoute } from "@/lib/api"
import { register } from "@/lib/auth/register"
import { registerSchema } from "@/lib/validation"

export const POST = publicRoute(async (request) =>
  register(await parseBody(request, registerSchema)),
)
