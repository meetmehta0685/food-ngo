import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr"

import { ButtonLink } from "@/components/button-link"
import { EmptyState } from "@/components/empty-state"
import { PageHeader } from "@/components/layout/page-header"
import { MatchActions } from "@/components/ngo/match-actions"
import { Badge } from "@/components/ui/badge"
import { requireUser } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { formatDateTime } from "@/lib/format-date"

const URGENT_MS = 60 * 60_000

export const metadata = { title: "Rescue inbox" }

export default async function NgoInboxPage() {
  const user = await requireUser("NGO")
  const now = new Date()
  const urgentBefore = new Date(now.getTime() + URGENT_MS)
  const matches = await db.ngoMatchCandidate.findMany({
    where: {
      ngoUserId: user.id,
      state: "PENDING",
      donation: { pickupBy: { gt: now } },
    },
    include: { donation: { include: { donor: { select: { name: true } } } } },
    orderBy: { donation: { pickupBy: "asc" } },
  })

  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        title="Rescue inbox"
        description="Food reported near you, most urgent first. The first NGO to accept gets it."
        actions={
          <ButtonLink href="/ngo/deliveries" variant="outline">
            Active deliveries
            <ArrowRightIcon />
          </ButtonLink>
        }
      />
      {matches.length === 0 ? (
        <EmptyState
          title="No pending requests"
          description="Requests appear here when you are among the nearest NGOs."
        />
      ) : (
        <ul className="border-t">
          {matches.map(({ id, distanceKm, donation }) => (
            <li
              key={id}
              className="grid gap-4 border-b py-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-8"
            >
              <div className="flex min-w-0 flex-col gap-2">
                <div className="flex flex-wrap items-center gap-3">
                  <Badge variant={donation.pickupBy < urgentBefore ? "destructive" : "outline"}>
                    Pickup by {formatDateTime(donation.pickupBy)}
                  </Badge>
                  <span className="text-muted-foreground tabular text-sm">{distanceKm.toFixed(1)} km away</span>
                </div>
                <h2 className="text-2xl">{donation.foodType}</h2>
                <p className="text-muted-foreground text-sm">
                  {donation.quantity} · {donation.servesCount} portions · from {donation.donor.name}
                </p>
                <p className="text-muted-foreground text-sm">{donation.address}</p>
                {donation.notes ? <p className="text-sm">{donation.notes}</p> : null}
              </div>
              <MatchActions matchId={id} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
