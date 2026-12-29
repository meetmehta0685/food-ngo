"use client"

import { LngLatBounds, Marker, type GeoJSONSource } from "maplibre-gl"
import { useEffect, useEffectEvent, useMemo, useState } from "react"

import { useMap } from "@/components/maps/use-map"
import { formatDateTime } from "@/lib/format-date"
import type { Point } from "@/lib/geo"
import { rescueChannel, type LiveLocation } from "@/lib/realtime/channels"
import { useChannel } from "@/lib/realtime/use-channel"

type LabelledPoint = Point & { label: string }
type Courier = LabelledPoint & { seenAt: Date }

// MapLibre paint properties cannot read CSS variables or oklch();
// this is --primary as hex.
const ROUTE_COLOR = "#be2323"

/** Shows the pickup, the NGO and whoever carries the food, live if possible. */
export function MapView({
  pickup,
  ngo,
  courier,
  liveAssignmentId = null,
}: {
  pickup: LabelledPoint
  ngo: LabelledPoint | null
  courier: Courier | null
  liveAssignmentId?: string | null
}) {
  const { containerRef, map } = useMap(pickup, 13)
  const [live, setLive] = useState<Courier | null>(null)

  useChannel(liveAssignmentId && rescueChannel(liveAssignmentId), (data) => {
    const { lat, lng, seenAt } = data as LiveLocation
    setLive({ lat, lng, seenAt: new Date(seenAt), label: courier?.label ?? "Volunteer" })
  })

  // Polling may bring a newer position than a realtime channel that dropped.
  const latest =
    liveAssignmentId && live && (!courier || live.seenAt > courier.seenAt) ? live : courier

  // Parents pass fresh objects on every refresh; compare by value so the map
  // only redraws when something moved.
  const pointsKey = JSON.stringify([
    { ...pickup, color: "var(--primary)" },
    latest && {
      ...latest,
      label: `${latest.label}, seen ${formatDateTime(latest.seenAt)}`,
      color: "var(--warning)",
    },
    ngo && { ...ngo, color: "var(--foreground)" },
  ])
  const points = useMemo(
    () =>
      (JSON.parse(pointsKey) as ((LabelledPoint & { color: string }) | null)[]).filter(
        (point) => point !== null,
      ),
    [pointsKey],
  )

  useEffect(() => {
    map?.addSource("route", {
      type: "geojson",
      data: { type: "FeatureCollection", features: [] },
    })
    map?.addLayer({
      id: "route",
      type: "line",
      source: "route",
      paint: { "line-color": ROUTE_COLOR, "line-opacity": 0.85, "line-width": 4 },
    })
  }, [map])

  useEffect(() => {
    if (!map) {
      return
    }

    const markers = points.map((point) => {
      const marker = new Marker({ color: point.color }).setLngLat(point).addTo(map)
      marker.getElement().ariaLabel = point.label
      return marker
    })
    map.getSource<GeoJSONSource>("route")?.setData({
      type: "Feature",
      properties: {},
      geometry: {
        type: "LineString",
        coordinates: points.map(({ lat, lng }) => [lng, lat]),
      },
    })

    return () => markers.forEach((marker) => marker.remove())
  }, [map, points])

  const fitPoints = useEffectEvent(() =>
    map?.fitBounds(
      points.reduce((bounds, point) => bounds.extend(point), new LngLatBounds()),
      { padding: 60, maxZoom: 15, duration: 500 },
    ),
  )

  // Not on every move, which would undo the user's own panning and zooming.
  useEffect(() => {
    fitPoints()
  }, [map, points.length])

  return (
    <div className="flex flex-col gap-2">
      <div
        ref={containerRef}
        role="application"
        aria-label="Rescue map"
        className="h-80 w-full rounded-lg border"
      />
      <ul className="text-muted-foreground tabular flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {points.map(({ label, color }) => (
          <li key={color} className="flex items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: color }} />
            {label}
          </li>
        ))}
      </ul>
    </div>
  )
}
