import { userRoute } from "@/lib/api"
import { db } from "@/lib/db"

export const GET = userRoute(null, async ({ user }) => ({
  unread: await db.notification.count({
    where: { userId: user.id, readAt: null },
  }),
}))

/** Marks everything as read. */
export const PATCH = userRoute(null, async ({ user }) => {
  await db.notification.updateMany({
    where: { userId: user.id, readAt: null },
    data: { readAt: new Date() },
  })
})
