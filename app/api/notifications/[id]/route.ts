import { userRoute } from "@/lib/api"
import { db } from "@/lib/db"

export const DELETE = userRoute(null, async ({ id, user }) => {
  await db.notification.deleteMany({ where: { id, userId: user.id } })
})
