"use client"

import { CrosshairIcon, MapPinIcon } from "@phosphor-icons/react"
import { useEffect, useRef, useState } from "react"

import { ActionButton } from "@/components/action-button"
import { ErrorAlert } from "@/components/error-alert"
import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { Textarea } from "@/components/ui/input"
import { api } from "@/lib/api-client"
import type { Point } from "@/lib/geo"
import type { Place } from "@/lib/geocode"
import { currentPosition } from "@/lib/geolocation"
import { useAction } from "@/lib/use-action"

const SEARCH_DELAY_MS = 450

/** An address input that can also place the pin, by suggestion or by GPS. */
export function AddressField({
  label,
  placeholder,
  point,
  onPoint,
}: {
  label: string
  placeholder: string
  point: Point | null
  onPoint: (point: Point) => void
}) {
  const [address, setAddress] = useState("")
  const [suggestions, setSuggestions] = useState<Place[]>([])
  const search = useRef<AbortController>(null)
  const latestPoint = useRef(point)
  const input = useRef<HTMLTextAreaElement>(null)
  const locate = useAction()

  const cancelSearch = () => search.current?.abort()
  useEffect(() => cancelSearch, [])
  useEffect(() => {
    latestPoint.current = point
  }, [point])

  const suggest = (query: string) => {
    cancelSearch()
    setSuggestions([])

    if (query.trim().length < 4) {
      return
    }

    const { signal } = (search.current = new AbortController())

    setTimeout(async () => {
      if (signal.aborted) return

      // Suggestions are optional: the pin can still be placed by hand.
      const places = await api<Place[]>(
        "GET",
        `/api/geocode?q=${encodeURIComponent(query)}`,
      ).catch(() => [])

      if (!signal.aborted) setSuggestions(places)
    }, SEARCH_DELAY_MS)
  }

  const choose = ({ address, lat, lng }: Place) => {
    cancelSearch()
    setAddress(address)
    setSuggestions([])
    onPoint({ lat, lng })
    input.current?.focus()
  }

  const locateDevice = () => {
    cancelSearch()
    setSuggestions([])

    return locate.run(async () => {
      const { latitude: lat, longitude: lng } = await currentPosition()

      // Both steps can take a while; never replace what the user chose meanwhile.
      if (latestPoint.current !== point) return

      const here = { lat, lng }
      onPoint(here)

      const [place] = await api<Place[]>("GET", `/api/geocode?lat=${lat}&lng=${lng}`).catch(
        () => [],
      )

      if (place && latestPoint.current === here) {
        setAddress((current) => (current === address ? place.address : current))
      }
    })
  }

  return (
    <div className="flex flex-col gap-3">
      <Field label={label}>
        <Textarea
          ref={input}
          name="address"
          placeholder={placeholder}
          value={address}
          onChange={(event) => {
            setAddress(event.target.value)
            suggest(event.target.value)
          }}
          minLength={6}
          maxLength={255}
          required
        />
      </Field>
      {suggestions.length > 0 ? (
        <ul aria-label="Address suggestions">
          {suggestions.map((place) => (
            <li key={`${place.lat}:${place.lng}`}>
              <Button
                variant="ghost"
                className="h-auto w-full justify-start py-2.5 text-left font-normal whitespace-normal sm:h-auto"
                onClick={() => choose(place)}
              >
                <MapPinIcon />
                {place.address}
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      <ActionButton
        icon={CrosshairIcon}
        pending={locate.pending}
        variant="outline"
        size="sm"
        className="w-fit"
        onClick={locateDevice}
      >
        Use my location
      </ActionButton>
      <ErrorAlert message={locate.error} />
    </div>
  )
}
