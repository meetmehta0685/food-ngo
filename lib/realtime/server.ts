import { Rest } from "ably"

import { ApiError } from "@/lib/api-error"
import { db } from "@/lib/db"
import {
  rescueChannel,
  userChannel,
  type LiveLocation,
} from "@/lib/realtime/channels"
import { activeRescueStatuses } from "@/lib/status"

const ably = process.env.ABLY_API_KEY
  ? new Rest({
      key: process.env.ABLY_API_KEY,
      httpRequestTimeout: 2_000,
      httpMaxRetryDuration: 2_000,
    })
  : null

// The database is the source of truth and clients also poll, so a failed
// publish only delays a screen. It must never fail the request.
async function publish(channels: string[], event: string, data?: unknown) {
  try {
    await Promise.all(
      channels.map((name) => ably?.channels.get(name).publish(event, data)),
    )
  } catch (error) {
    console.error("realtime publish failed", error)
  }
}

/** Tells these users' open screens to refetch. Call after committing. */
export function refreshUsers(userIds: string[]) {
  return publish(userIds.map(userChannel), "refresh")
}

export function publishLocation(assignmentId: string, location: LiveLocation) {
  return publish([rescueChannel(assignmentId)], "location", location)
}

/** A token for the user's own channel plus the live rescues their NGO receives. */
export async function createRealtimeToken(userId: string) {
  if (!ably) {
    throw new ApiError(503, "Realtime is not configured.")
  }

  const assignments = await db.rescueAssignment.findMany({
    where: {
      donation: { assignedNgoId: userId },
      status: { in: activeRescueStatuses },
    },
    select: { id: true },
  })
  const channels = [
    userChannel(userId),
    ...assignments.map(({ id }) => rescueChannel(id)),
  ]

  return ably.auth.createTokenRequest({
    clientId: userId,
    capability: Object.fromEntries(
      channels.map((name) => [name, ["subscribe"]]),
    ),
  })
}
