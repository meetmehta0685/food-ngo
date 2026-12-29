import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr"

import { ButtonLink } from "@/components/button-link"
import { EmptyState } from "@/components/empty-state"
import { PageHeader } from "@/components/layout/page-header"
import { Badge } from "@/components/ui/badge"
import { requireUser } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { enumLabel } from "@/lib/status"

export const metadata = { title: "Active deliveries" }

export default async function NgoDeliveriesPage() {
  const user = await requireUser("NGO")
  const deliveries = await db.donation.findMany({
    where: { assignedNgoId: user.id, status: { not: "DELIVERED" } },
    include: { donor: { select: { name: true } } },
    orderBy: { pickupBy: "asc" },
  })

  return (
    <div className="flex flex-col gap-10">
      <PageHeader title="Active deliveries" description="Rescues you accepted that have not arrived yet." />
      {deliveries.length === 0 ? (
        <EmptyState
          title="No active deliveries"
          description="Accept a request from your inbox to start one."
        >
          <ButtonLink href="/ngo/inbox">
            Open rescue inbox
            <ArrowRightIcon />
          </ButtonLink>
        </EmptyState>
      ) : (
        <ul className="border-t">
          {deliveries.map((delivery) => (
            <li
              key={delivery.id}
              className="flex flex-col gap-4 border-b py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8"
            >
              <div className="flex min-w-0 flex-col gap-2">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-2xl">{delivery.foodType}</h2>
                  <Badge>{enumLabel(delivery.status)}</Badge>
                </div>
                <p className="text-muted-foreground text-sm">
                  {delivery.quantity} · from {delivery.donor.name} · {delivery.address}
                </p>
              </div>
              <ButtonLink href={`/ngo/deliveries/${delivery.id}`} variant="outline">
                Open
                <ArrowRightIcon />
              </ButtonLink>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
