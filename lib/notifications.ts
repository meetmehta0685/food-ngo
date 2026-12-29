import type { Tx } from "@/lib/db"

export async function notify(
  tx: Tx,
  userIds: string[],
  message: { title: string; body: string },
) {
  await tx.notification.createMany({
    data: userIds.map((userId) => ({ userId, ...message })),
  })
}
