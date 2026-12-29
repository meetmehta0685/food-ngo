"use client"

import dynamic from "next/dynamic"

const loading = () => (
  <div className="bg-muted text-muted-foreground flex h-80 items-center justify-center rounded-lg border text-sm">
    Loading map…
  </div>
)

// MapLibre is large and needs the DOM, so it loads separately and client-side.
export const MapView = dynamic(
  () => import("@/components/maps/map-view").then((module) => module.MapView),
  { ssr: false, loading },
)

export const MapPicker = dynamic(
  () => import("@/components/maps/map-picker").then((module) => module.MapPicker),
  { ssr: false, loading },
)
