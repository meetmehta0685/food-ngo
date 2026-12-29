import type { Prisma } from "@prisma/client"

export const timelineInclude = {
  statusEvents: {
    include: { actor: { select: { name: true, role: true } } },
    orderBy: { createdAt: "asc" },
  },
} satisfies Prisma.DonationInclude

export type TimelineEvent = Prisma.DonationGetPayload<{
  include: typeof timelineInclude
}>["statusEvents"][number]

/** Where the NGO last was, when it is collecting the food itself. */
export function lastNgoLocation(events: TimelineEvent[]) {
  const { lat, lng, createdAt } = events.findLast((event) => event.lat !== null) ?? {}
  return lat != null && lng != null && createdAt
    ? { lat, lng, label: "NGO", seenAt: createdAt }
    : null
}
