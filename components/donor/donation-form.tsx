"use client"

import {
  ArrowRightIcon,
  BreadIcon,
  CarrotIcon,
  ClockIcon,
  ForkKnifeIcon,
  PackageIcon,
} from "@phosphor-icons/react"
import { useRouter } from "next/navigation"
import { useState, type FormEvent } from "react"

import { ActionButton } from "@/components/action-button"
import { ErrorAlert } from "@/components/error-alert"
import { MapPicker } from "@/components/maps"
import { AddressField } from "@/components/maps/address-field"
import { Card, CardHeader } from "@/components/ui/card"
import { Field, FieldSet } from "@/components/ui/field"
import { Input, Textarea } from "@/components/ui/input"
import { ToggleGroup } from "@/components/ui/toggle-group"
import { api } from "@/lib/api-client"
import type { Point } from "@/lib/geo"
import { useAction } from "@/lib/use-action"

const foodPresets = [
  { value: "Cooked meals", label: "Cooked meals", icon: ForkKnifeIcon },
  { value: "Packaged goods", label: "Packaged goods", icon: PackageIcon },
  { value: "Bakery and grains", label: "Bakery and grains", icon: BreadIcon },
  { value: "Produce and dairy", label: "Produce and dairy", icon: CarrotIcon },
]

const deadlinePresets = [
  { value: "2", label: "In 2 hours", icon: ClockIcon },
  { value: "4", label: "In 4 hours", icon: ClockIcon },
  { value: "8", label: "In 8 hours", icon: ClockIcon },
]

/** The local wall-clock value a datetime-local input expects. */
function hoursFromNow(hours: number) {
  const date = new Date(Date.now() + hours * 3_600_000)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16)
}

export function DonationForm() {
  const router = useRouter()
  const { pending, error, run } = useAction()
  const [foodType, setFoodType] = useState("")
  const [pickupBy, setPickupBy] = useState("")
  const [deadlinePreset, setDeadlinePreset] = useState<string | null>(null)
  const [point, setPoint] = useState<Point | null>(null)

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))

    run(async () => {
      if (!point) {
        throw new Error("Place the pickup pin on the map.")
      }

      const { donationId } = await api<{ donationId: string }>("POST", "/api/donations", {
        ...fields,
        ...point,
        servesCount: Number(fields.servesCount),
        estimatedWeightKg: Number(fields.estimatedWeightKg),
        pickupBy: new Date(pickupBy).toISOString(),
      })
      return () => router.push(`/track/${donationId}`)
    })
  }

  return (
    <form
      method="post"
      onSubmit={submit}
      className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(20rem,0.8fr)] lg:gap-8"
    >
      <Card className="gap-9 sm:p-8">
        <FieldSet legend="Start with the food">
          <ToggleGroup
            label="Food category"
            options={foodPresets}
            value={foodType}
            onChange={setFoodType}
            className="sm:grid-cols-2"
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Food description">
              <Input
                name="foodType"
                placeholder="e.g. paneer, rice, dal"
                value={foodType}
                onChange={(event) => setFoodType(event.target.value)}
                minLength={2}
                maxLength={120}
                required
              />
            </Field>
            <Field label="Quantity and packaging">
              <Input name="quantity" placeholder="e.g. 5 thermal containers" maxLength={120} required />
            </Field>
            <Field label="Portions">
              <Input name="servesCount" type="number" min={1} max={10000} defaultValue={20} required />
            </Field>
            <Field label="Weight (kg)">
              <Input
                name="estimatedWeightKg"
                type="number"
                min={0.1}
                max={1000}
                step="any"
                defaultValue={5}
                required
              />
            </Field>
          </div>
        </FieldSet>

        <FieldSet legend="Set the safe window">
          <ToggleGroup
            label="Pickup deadline shortcut"
            options={deadlinePresets}
            value={deadlinePreset}
            onChange={(hours) => {
              setDeadlinePreset(hours)
              setPickupBy(hoursFromNow(Number(hours)))
            }}
            className="sm:grid-cols-3"
          />
          <Field label="Latest pickup">
            <Input
              type="datetime-local"
              value={pickupBy}
              onChange={(event) => {
                setDeadlinePreset(null)
                setPickupBy(event.target.value)
              }}
              required
            />
          </Field>
        </FieldSet>

        <FieldSet legend="Place the pickup">
          <AddressField
            label="Address and instructions"
            placeholder="Building name, kitchen entrance, floor…"
            point={point}
            onPoint={setPoint}
          />
          <Field label="Storage and handling notes (optional)">
            <Textarea
              name="notes"
              maxLength={600}
              placeholder="Dietary information, refrigeration, loading access…"
            />
          </Field>
        </FieldSet>

        <ErrorAlert message={error} />
        <ActionButton type="submit" size="lg" icon={ArrowRightIcon} pending={pending}>
          Alert nearby NGOs
        </ActionButton>
      </Card>

      <Card className="lg:sticky lg:top-24">
        <CardHeader
          title="Pickup pin"
          description="Click the map or drag the pin to the exact spot a volunteer should come to."
        />
        <MapPicker point={point} onChange={setPoint} />
      </Card>
    </form>
  )
}
