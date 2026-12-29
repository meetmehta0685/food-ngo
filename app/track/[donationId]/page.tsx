import { notFound } from "next/navigation"

import { PageHeader } from "@/components/layout/page-header"
import { MapView } from "@/components/maps"
import { PickupOtpCard } from "@/components/tracking/pickup-otp-card"
import { StatusTimeline } from "@/components/tracking/status-timeline"
import { Badge } from "@/components/ui/badge"
import { Card, CardHeader } from "@/components/ui/card"
import { requireUser } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { lastNgoLocation, timelineInclude } from "@/lib/donations/timeline"
import { donationLabel } from "@/lib/status"

export const metadata = { title: "Track a rescue" }

export default async function TrackingPage({
  params,
}: {
  params: Promise<{ donationId: string }>
}) {
  const user = await requireUser("DONOR")
  const { donationId } = await params
  const donation = await db.donation.findUnique({
    where: { id: donationId, donorId: user.id },
    include: {
      ...timelineInclude,
      assignedNgo: true,
      rescueAssignments: {
        where: { status: "ARRIVED_AT_PICKUP" },
        select: { id: true },
      },
    },
  })

  if (!donation) {
    notFound()
  }

  const ngo = donation.assignedNgo
  const [arrivedAssignment] = donation.rescueAssignments

  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        title={donation.foodType}
        description={`${donation.quantity}, pickup from ${donation.address}`}
        actions={<Badge>{donationLabel(donation)}</Badge>}
      />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(20rem,0.85fr)]">
        <Card>
          <CardHeader
            title="Pickup handoff"
            description="For privacy, only the assigned NGO sees the volunteer's live location."
          />
          {arrivedAssignment ? (
            <PickupOtpCard key={arrivedAssignment.id} assignmentId={arrivedAssignment.id} />
          ) : null}
          <MapView
            pickup={{ lat: donation.lat, lng: donation.lng, label: "Pickup" }}
            ngo={ngo && { lat: ngo.lat, lng: ngo.lng, label: ngo.orgName }}
            courier={lastNgoLocation(donation.statusEvents)}
          />
        </Card>
        <Card>
          <CardHeader title="Timeline" />
          <StatusTimeline status={donation.status} events={donation.statusEvents} />
        </Card>
      </div>
    </div>
  )
}
