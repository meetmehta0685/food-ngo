import { ApiError } from "@/lib/api-error"
import { publicRoute } from "@/lib/api"
import { reverseGeocode, searchPlaces } from "@/lib/geocode"
import { pointSchema } from "@/lib/validation"

/** `?q=` searches for places; `?lat=&lng=` finds the address of a point. */
export const GET = publicRoute(async (request) => {
  const params = new URL(request.url).searchParams
  const query = params.get("q")?.trim()

  if (query) {
    return searchPlaces(query)
  }

  const point = pointSchema.safeParse({
    lat: Number(params.get("lat") ?? NaN),
    lng: Number(params.get("lng") ?? NaN),
  })

  if (!point.success) {
    throw new ApiError(400, "Provide a query or a valid point.")
  }

  return reverseGeocode(point.data)
})
