import { MapPinIcon, PackageIcon } from "@phosphor-icons/react/dist/ssr"

import { EmptyState } from "@/components/empty-state"
import { KolamRoute } from "@/components/kolam/kolam-route"
import { PageHeader } from "@/components/layout/page-header"
import { MapView } from "@/components/maps"
import { Badge } from "@/components/ui/badge"
import { Card, CardHeader } from "@/components/ui/card"
import { AvailabilityControl } from "@/components/volunteer/availability-control"
import { LocationTracker } from "@/components/volunteer/location-tracker"
import { OfferActions } from "@/components/volunteer/offer-actions"
import { PickupVerification } from "@/components/volunteer/pickup-verification"
import { requireUser } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { formatDateTime, formatTime } from "@/lib/format-date"
import { reassignExpiredOffers } from "@/lib/rescue/service"
import { activeRescueStatuses, enumLabel } from "@/lib/status"

const missionStages = [
  { status: "EN_ROUTE_TO_PICKUP", label: "Travel to the pickup" },
  { status: "ARRIVED_AT_PICKUP", label: "Collect the food and code" },
  { status: "EN_ROUTE_TO_NGO", label: "Travel to the NGO" },
  { status: "ARRIVED_AT_NGO", label: "Wait for the NGO to confirm" },
]

export const metadata = { title: "Rescues" }

export default async function VolunteerPage() {
  const user = await requireUser("VOLUNTEER")

  await reassignExpiredOffers()

  const profile = await db.volunteerProfile.findUniqueOrThrow({
    where: { userId: user.id },
    include: {
      // The database allows at most one active assignment per volunteer.
      assignments: {
        where: { status: { in: activeRescueStatuses } },
        include: {
          donation: {
            include: { donor: { select: { name: true } }, assignedNgo: true },
          },
        },
      },
    },
  })
  const rescue = profile.assignments.at(0)
  const donation = rescue?.donation
  const ngo = donation?.assignedNgo

  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        title="Move the next handoff"
        description="Go on duty and keep this page open. Offers go to the nearest volunteer first."
      />

      {rescue && donation && ngo ? (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(20rem,0.9fr)]">
          <Card>
            <Badge variant="secondary">{enumLabel(rescue.status)}</Badge>
            <CardHeader
              title={donation.foodType}
              description={`${donation.quantity} for ${ngo.orgName}, pickup by ${formatDateTime(donation.pickupBy)}`}
            />
            <p className="tabular inline-flex items-center gap-2">
              <PackageIcon className="text-primary" /> {donation.estimatedWeightKg} kg
            </p>
            {rescue.status === "OFFERED" ? (
              <>
                <p className="tabular inline-flex items-center gap-2">
                  <MapPinIcon className="text-primary" /> {rescue.distanceKm.toFixed(1)} km away.
                  Offer expires at {formatTime(rescue.offerExpiresAt)}.
                </p>
                <OfferActions key={rescue.id} assignmentId={rescue.id} />
              </>
            ) : (
              <>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
                  <dt className="font-semibold">Pickup</dt>
                  <dd>
                    {donation.donor.name}, {donation.address}
                  </dd>
                  <dt className="font-semibold">Drop-off</dt>
                  <dd>
                    {ngo.orgName}, {ngo.address},{" "}
                    <a href={`tel:${ngo.phone}`} className="underline">
                      {ngo.phone}
                    </a>
                  </dd>
                  {donation.notes ? (
                    <>
                      <dt className="font-semibold">Notes</dt>
                      <dd>{donation.notes}</dd>
                    </>
                  ) : null}
                </dl>
                {rescue.status === "ARRIVED_AT_PICKUP" ? (
                  <PickupVerification assignmentId={rescue.id} />
                ) : null}
                <LocationTracker assignmentId={rescue.id} status={rescue.status} />
              </>
            )}
          </Card>
          {rescue.status === "OFFERED" ? null : (
            <Card>
              <KolamRoute
                variant="list"
                stages={missionStages}
                current={missionStages.findIndex(({ status }) => status === rescue.status)}
                label="Mission checklist"
              />
              <MapView
                pickup={{ lat: donation.lat, lng: donation.lng, label: "Pickup" }}
                ngo={{ lat: ngo.lat, lng: ngo.lng, label: ngo.orgName }}
                courier={
                  rescue.lastLat !== null && rescue.lastLng !== null && rescue.lastLocationAt
                    ? {
                        lat: rescue.lastLat,
                        lng: rescue.lastLng,
                        label: "You",
                        seenAt: rescue.lastLocationAt,
                      }
                    : null
                }
              />
            </Card>
          )}
        </div>
      ) : (
        <>
          <AvailabilityControl
            isAvailable={profile.isAvailable}
            lastLocationAt={profile.lastLocationAt}
          />
          {profile.isAvailable ? (
            <EmptyState
              title="Waiting for a rescue"
              description="Keep this page open. New offers appear here and expire quickly."
            />
          ) : null}
        </>
      )}
    </div>
  )
}
