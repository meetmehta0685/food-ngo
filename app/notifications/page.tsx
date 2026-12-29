import { EmptyState } from "@/components/empty-state"
import { PageHeader } from "@/components/layout/page-header"
import { DeleteNotificationButton } from "@/components/notifications/delete-notification-button"
import { MarkNotificationsRead } from "@/components/notifications/mark-notifications-read"
import { Badge } from "@/components/ui/badge"
import { requireUser } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { formatDateTime } from "@/lib/format-date"

export const metadata = { title: "Notifications" }

export default async function NotificationsPage() {
  const user = await requireUser()
  const notifications = await db.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 60,
  })

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-10">
      <PageHeader title="Notifications" description="Updates about your rescues." />
      {notifications.length === 0 ? (
        <EmptyState title="Nothing yet" description="Updates about your rescues will appear here." />
      ) : (
        <>
          <MarkNotificationsRead latestId={notifications[0].id} />
          <ul className="border-t">
            {notifications.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-4 border-b py-5">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-sans text-base tracking-normal">{item.title}</h2>
                    {item.readAt ? null : <Badge variant="warning">New</Badge>}
                  </div>
                  <p className="text-muted-foreground">{item.body}</p>
                  <time dateTime={item.createdAt.toISOString()} className="text-muted-foreground text-sm">
                    {formatDateTime(item.createdAt)}
                  </time>
                </div>
                <DeleteNotificationButton id={item.id} title={item.title} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
