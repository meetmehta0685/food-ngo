import { ArrowRightIcon, PlusIcon } from "@phosphor-icons/react/dist/ssr"

import { ButtonLink } from "@/components/button-link"
import { EmptyState } from "@/components/empty-state"
import { PageHeader } from "@/components/layout/page-header"
import { Badge } from "@/components/ui/badge"
import { requireUser } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { formatDateTime } from "@/lib/format-date"
import { donationLabel } from "@/lib/status"

export const metadata = { title: "My rescues" }

export default async function DonorRequestsPage() {
  const user = await requireUser("DONOR")
  const donations = await db.donation.findMany({
    where: { donorId: user.id },
    include: { assignedNgo: { select: { orgName: true } } },
    orderBy: { createdAt: "desc" },
  })
  const delivered = donations.filter(({ status }) => status === "DELIVERED")
  const portionsDelivered = delivered.reduce((sum, { servesCount }) => sum + servesCount, 0)

  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        title="Your rescue history"
        description={`Welcome back, ${user.name}. Report new surplus or follow an active handover.`}
        actions={
          <ButtonLink href="/donor/new" size="lg">
            <PlusIcon />
            Report surplus
          </ButtonLink>
        }
      />

      {donations.length === 0 ? (
        <EmptyState
          title="No rescue requests yet"
          description="Report your first surplus and nearby NGOs will be alerted."
        />
      ) : (
        <>
          <dl className="grid border-y sm:grid-cols-3 sm:divide-x">
            <Figure label="Portions delivered" value={portionsDelivered} />
            <Figure label="Not yet delivered" value={donations.length - delivered.length} />
            <Figure label="Total requests" value={donations.length} />
          </dl>
          <ul className="border-t">
            {donations.map((donation) => (
              <li
                key={donation.id}
                className="flex flex-col gap-4 border-b py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8"
              >
                <div className="flex min-w-0 flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-2xl">{donation.foodType}</h2>
                    <Badge variant={donation.status === "DELIVERED" ? "success" : "outline"}>
                      {donationLabel(donation)}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground tabular text-sm">
                    {donation.quantity} · {donation.servesCount} portions ·{" "}
                    {donation.assignedNgo?.orgName ?? "No partner yet"} · Pickup by{" "}
                    {formatDateTime(donation.pickupBy)}
                  </p>
                </div>
                <ButtonLink href={`/track/${donation.id}`} variant="outline">
                  Track
                  <ArrowRightIcon />
                </ButtonLink>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

function Figure({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col-reverse gap-1 border-b py-5 last:border-b-0 sm:border-b-0 sm:px-6 sm:first:pl-0">
      <dt className="text-muted-foreground text-sm">{label}</dt>
      <dd className="font-display tabular text-4xl leading-none">{value.toLocaleString("en-IN")}</dd>
    </div>
  )
}
