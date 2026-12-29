"use client"

import { Marker, type MapMouseEvent } from "maplibre-gl"
import { useEffect, useEffectEvent } from "react"

import { useMap } from "@/components/maps/use-map"
import type { Point } from "@/lib/geo"

const INDIA = { lat: 22.5, lng: 79 }

/** A map with one pin, placed by clicking or dragging. */
export function MapPicker({
  point,
  onChange,
}: {
  point: Point | null
  onChange: (point: Point) => void
}) {
  const { containerRef, map } = useMap(point ?? INDIA, point ? 15 : 3.5)
  const handleChange = useEffectEvent(({ lat, lng }: Point) => onChange({ lat, lng }))

  useEffect(() => {
    if (!map) {
      return
    }

    const handleClick = (event: MapMouseEvent) => handleChange(event.lngLat)
    map.on("click", handleClick)
    return () => {
      map.off("click", handleClick)
    }
  }, [map])

  useEffect(() => {
    if (!map || !point) {
      return
    }

    const marker = new Marker({ color: "var(--primary)", draggable: true })
      .setLngLat(point)
      .addTo(map)
    marker.on("dragend", () => handleChange(marker.getLngLat()))
    map.easeTo({ center: point, zoom: Math.max(map.getZoom(), 15) })

    return () => {
      marker.remove()
    }
  }, [map, point])

  return (
    <div
      ref={containerRef}
      role="application"
      aria-label="Pick a location on the map"
      className="h-80 w-full rounded-lg border"
    />
  )
}
