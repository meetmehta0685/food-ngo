import "maplibre-gl/dist/maplibre-gl.css"

import { Map as MapLibreMap, NavigationControl, setWorkerUrl } from "maplibre-gl"
import { useEffect, useEffectEvent, useRef, useState } from "react"

import type { Point } from "@/lib/geo"

// Bundling breaks MapLibre's import.meta.url worker lookup; postinstall copies
// the worker and its shared chunk into public/maplibre.
setWorkerUrl("/maplibre/maplibre-gl-worker.mjs")

/** Creates an OpenStreetMap map in `containerRef`; `map` is null until loaded. */
export function useMap(initialCenter: Point, initialZoom: number) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<MapLibreMap | null>(null)

  const createMap = useEffectEvent(
    (container: HTMLDivElement) =>
      new MapLibreMap({
        container,
        center: initialCenter,
        zoom: initialZoom,
        style: {
          version: 8,
          sources: {
            osm: {
              type: "raster",
              tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
              tileSize: 256,
              attribution:
                '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
            },
          },
          layers: [{ id: "osm", type: "raster", source: "osm" }],
        },
      }),
  )

  useEffect(() => {
    if (!containerRef.current) {
      return
    }

    let created: MapLibreMap

    try {
      created = createMap(containerRef.current)
    } catch (error) {
      // No WebGL. Everything except the map itself still works.
      console.error("The map could not start", error)
      return
    }

    created.addControl(new NavigationControl({ showCompass: false }))
    // Markers and layers need only the style, not the first tiles.
    created.once("style.load", () => setMap(created))

    return () => {
      created.remove()
      setMap(null)
    }
  }, [])

  return { containerRef, map }
}
