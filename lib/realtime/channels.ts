export const userChannel = (userId: string) => `user:${userId}`

export const rescueChannel = (assignmentId: string) => `rescue:${assignmentId}`

/** Published on a rescue channel each time the volunteer's phone reports in. */
export type LiveLocation = { lat: number; lng: number; seenAt: string }
