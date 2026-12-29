import { userRoute } from "@/lib/api"
import { createRealtimeToken } from "@/lib/realtime/server"

export const GET = userRoute(null, ({ user }) => createRealtimeToken(user.id))
