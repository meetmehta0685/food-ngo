import { notFound } from "next/navigation"

import { PageHeader } from "@/components/layout/page-header"
import { MapView } from "@/components/maps"
import { DeliveryActions } from "@/components/ngo/delivery-actions"
import { StatusTimeline } from "@/components/tracking/status-timeline"
import { Badge } from "@/components/ui/badge"
import { Card, CardHeader } from "@/components/ui/card"
import { requireUser } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { lastNgoLocation, timelineInclude } from "@/lib/donations/timeline"
import { formatDateTime, formatTime } from "@/lib/format-date"
import { reassignExpiredOffers } from "@/lib/rescue/service"
import { activeRescueStatuses, enumLabel } from "@/lib/status"

export const metadata = { title: "Delivery" }

export default async function DeliveryPage({
  params,
}: {
  params: Promise<{ donationId: string }>
}) {
  const user = await requireUser("NGO")
  const { donationId } = await params

  await reassignExpiredOffers()

  const donation = await db.donation.findUnique({
    where: { id: donationId, assignedNgoId: user.id },
    include: {
      ...timelineInclude,
      donor: { select: { name: true } },
      assignedNgo: true,
      rescueAssignments: {
        where: { status: { in: activeRescueStatuses } },
        include: { volunteer: { include: { user: { select: { name: true } } } } },
      },
    },
  })

  if (!donation?.assignedNgo) {
    notFound()
  }

  const ngo = donation.assignedNgo
  // The database allows at most one active assignment per donation.
  const rescue = donation.rescueAssignments.at(0) ?? null
  const travelling = rescue !== null && rescue.status !== "OFFERED"

  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        title={donation.foodType}
        description={`${donation.quantity} from ${donation.donor.name}`}
      />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(20rem,0.8fr)]">
        <Card>
          <CardHeader title="Route" description={`Pickup from ${donation.address}`} />
          <MapView
            key={rescue?.id}
            pickup={{ lat: donation.lat, lng: donation.lng, label: "Pickup" }}
            ngo={{ lat: ngo.lat, lng: ngo.lng, label: ngo.orgName }}
            courier={
              rescue?.lastLat != null && rescue.lastLng != null && rescue.lastLocationAt
                ? {
                    lat: rescue.lastLat,
                    lng: rescue.lastLng,
                    label: rescue.volunteer.user.name,
                    seenAt: rescue.lastLocationAt,
                  }
                : lastNgoLocation(donation.statusEvents)
            }
            liveAssignmentId={travelling ? rescue.id : null}
          />
          <p className="text-muted-foreground">
            Pickup by {formatDateTime(donation.pickupBy)}
            {donation.notes ? ` · ${donation.notes}` : ""}
          </p>
        </Card>
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader title="Collection" />
            {rescue ? (
              <div className="flex flex-col gap-2">
                <Badge variant="secondary">{enumLabel(rescue.status)}</Badge>
                <p className="text-base font-semibold">{rescue.volunteer.user.name}</p>
                {travelling ? (
                  <p className="text-muted-foreground tabular">
                    {enumLabel(rescue.volunteer.vehicleType)} ·{" "}
                    <a href={`tel:${rescue.volunteer.phone}`} className="underline">
                      {rescue.volunteer.phone}
                    </a>
                  </p>
                ) : (
                  <p className="text-muted-foreground tabular">
                    {rescue.distanceKm.toFixed(1)} km from the pickup. Offer expires at{" "}
                    {formatTime(rescue.offerExpiresAt)}.
                  </p>
                )}
              </div>
            ) : null}
            <DeliveryActions
              donationId={donation.id}
              status={donation.status}
              rescue={rescue && { id: rescue.id, status: rescue.status }}
            />
          </Card>
          <Card>
            <CardHeader title="Timeline" />
            <StatusTimeline status={donation.status} events={donation.statusEvents} />
          </Card>
        </div>
      </div>
    </div>
  )
}
