import type { Point } from "@/lib/geo"

export type Place = Point & { address: string }

type PhotonResponse = {
  features: {
    geometry: { coordinates: [lng: number, lat: number] }
    properties: Partial<Record<string, string>>
  }[]
}

const INDIA_BOUNDS = "68.1766,6.7471,97.4026,35.6745"
const ADDRESS_PARTS = [
  "locality",
  "district",
  "city",
  "county",
  "state",
  "postcode",
]

async function photon(path: string, params: Record<string, string>) {
  const query = new URLSearchParams({ ...params, lang: "en" })
  const response = await fetch(`https://photon.komoot.io${path}?${query}`, {
    headers: { "User-Agent": "food-rescue-network" },
    signal: AbortSignal.timeout(8_000),
  })

  if (!response.ok) {
    throw new Error(`Photon responded with ${response.status}`)
  }

  const { features } = (await response.json()) as PhotonResponse

  const places = features.flatMap(({ geometry, properties }): Place[] => {
    const { name, housenumber, street } = properties
    const [lng, lat] = geometry.coordinates
    const parts = [
      name,
      [housenumber, street].filter(Boolean).join(" "),
      ...ADDRESS_PARTS.map((part) => properties[part]),
    ]
    const address = [...new Set(parts.filter(Boolean))].join(", ")

    return address && properties.countrycode === "IN"
      ? [{ lat, lng, address }]
      : []
  })

  // Photon can return one place several times.
  return [...new Map(places.map((place) => [place.address, place])).values()]
}

export function searchPlaces(query: string) {
  return photon("/api/", { q: query, limit: "5", bbox: INDIA_BOUNDS })
}

export function reverseGeocode({ lat, lng }: Point) {
  return photon("/reverse", { lat: String(lat), lon: String(lng) })
}
