import type { DonationStatus } from "@prisma/client"

import { KolamRoute } from "@/components/kolam/kolam-route"
import type { TimelineEvent } from "@/lib/donations/timeline"
import { formatDateTime } from "@/lib/format-date"
import { donationStatusOrder, enumLabel } from "@/lib/status"
import { cn } from "@/lib/utils"

const stages = donationStatusOrder.map((status) => ({ label: enumLabel(status) }))

const actorLabel = { DONOR: "donor", NGO: "NGO", VOLUNTEER: "volunteer" }

export function StatusTimeline({
  status,
  events,
}: {
  status: DonationStatus
  events: TimelineEvent[]
}) {
  const delivered = status === "DELIVERED"

  return (
    <div className="flex flex-col gap-5">
      <KolamRoute
        variant="strip"
        stages={stages}
        current={delivered ? stages.length : donationStatusOrder.indexOf(status)}
        label={`Delivery progress: ${enumLabel(status)}`}
      />
      <ol>
        {events.map((event, index) => {
          const isLast = index === events.length - 1

          return (
            <li key={event.id} className="relative flex gap-4 pb-5 last:pb-0">
              {isLast ? null : (
                <span className="bg-foreground/20 absolute top-6 bottom-0 left-[0.6875rem] w-0.5" />
              )}
              <span className="mt-1 flex size-6 shrink-0 items-center justify-center" aria-hidden="true">
                <span
                  className={cn(
                    "size-3.5 rounded-full",
                    !isLast && "bg-foreground",
                    isLast && delivered && "bg-success",
                    isLast && !delivered && "bg-warning outline-warning outline-2 outline-offset-2",
                  )}
                />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <p className="text-base font-semibold">{enumLabel(event.status)}</p>
                  <time dateTime={event.createdAt.toISOString()} className="text-muted-foreground">
                    {formatDateTime(event.createdAt)}
                  </time>
                </div>
                <p className="text-muted-foreground">
                  by {event.actor.name} ({actorLabel[event.actor.role]})
                </p>
                {event.note ? <p className="mt-1">{event.note}</p> : null}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
