"use client"

import type { Role, VehicleType } from "@prisma/client"
import {
  ArrowRightIcon,
  BuildingsIcon,
  HandHeartIcon,
  TruckIcon,
} from "@phosphor-icons/react"
import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useState, type FormEvent } from "react"

import { ActionButton } from "@/components/action-button"
import { ErrorAlert } from "@/components/error-alert"
import { MapPicker } from "@/components/maps"
import { AddressField } from "@/components/maps/address-field"
import { Field, FieldSet } from "@/components/ui/field"
import { Input, Select } from "@/components/ui/input"
import { ToggleGroup } from "@/components/ui/toggle-group"
import { api } from "@/lib/api-client"
import type { Point } from "@/lib/geo"
import { useAction } from "@/lib/use-action"

const roles: { value: Role; label: string; icon: typeof TruckIcon }[] = [
  { value: "DONOR", label: "Donor", icon: HandHeartIcon },
  { value: "NGO", label: "NGO partner", icon: BuildingsIcon },
  { value: "VOLUNTEER", label: "Volunteer", icon: TruckIcon },
]

const vehicles: Record<VehicleType, string> = {
  BICYCLE: "Bicycle",
  MOTORCYCLE: "Motorcycle or scooter",
  CAR: "Car",
  VAN: "Van or mini truck",
  OTHER: "Other",
}

export function SignUpForm() {
  const router = useRouter()
  const { pending, error, run } = useAction()
  const [role, setRole] = useState<Role>("DONOR")
  const [point, setPoint] = useState<Point | null>(null)

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const { name, email, password, ...fields } = Object.fromEntries(
      new FormData(event.currentTarget),
    )

    run(async () => {
      if (role === "NGO" && !point) {
        throw new Error("Place your NGO on the map.")
      }

      await api("POST", "/api/register", {
        name,
        email,
        password,
        role,
        profile: {
          ...fields,
          ...point,
          serviceRadiusKm: Number(fields.serviceRadiusKm),
          capacityKg: Number(fields.capacityKg),
        },
      })

      const result = await signIn("credentials", { email, password, redirect: false })

      // The page sees the new session and redirects to the user's home.
      return result?.ok ? () => router.refresh() : () => router.push("/sign-in")
    })
  }

  return (
    <form method="post" onSubmit={submit} className="flex flex-col gap-7">
      <ToggleGroup
        label="Your role"
        options={roles}
        value={role}
        onChange={setRole}
        className="sm:grid-cols-3"
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name">
          <Input name="name" autoComplete="name" minLength={2} maxLength={100} required />
        </Field>
        <Field label="Email address">
          <Input name="email" type="email" autoComplete="email" required />
        </Field>
      </div>
      <Field label="Password (at least 8 characters)">
        <Input name="password" type="password" autoComplete="new-password" minLength={8} required />
      </Field>

      {role === "NGO" ? (
        <FieldSet legend="NGO profile">
          <Field label="Registered NGO or shelter name">
            <Input name="orgName" autoComplete="organization" minLength={2} maxLength={120} required />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <PhoneField />
            <Field label="Service radius (km)">
              <Input name="serviceRadiusKm" type="number" min={1} max={100} defaultValue={15} required />
            </Field>
          </div>
          <AddressField
            label="Kitchen or drop-off address"
            placeholder="Where volunteers should deliver"
            point={point}
            onPoint={setPoint}
          />
          <MapPicker point={point} onChange={setPoint} />
        </FieldSet>
      ) : null}

      {role === "VOLUNTEER" ? (
        <FieldSet legend="Transport profile">
          <div className="grid gap-4 sm:grid-cols-2">
            <PhoneField />
            <Field label="Vehicle">
              <Select name="vehicleType" defaultValue="MOTORCYCLE">
                {Object.entries(vehicles).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Capacity (kg)">
              <Input name="capacityKg" type="number" min={1} max={1000} step="any" defaultValue={20} required />
            </Field>
            <Field label="Operating radius (km)">
              <Input name="serviceRadiusKm" type="number" min={1} max={100} defaultValue={10} required />
            </Field>
          </div>
        </FieldSet>
      ) : null}

      <ErrorAlert message={error} />
      <ActionButton type="submit" size="lg" icon={ArrowRightIcon} pending={pending}>
        Create account
      </ActionButton>
    </form>
  )
}

function PhoneField() {
  return (
    <Field label="Phone">
      <Input name="phone" type="tel" autoComplete="tel" minLength={8} maxLength={20} required />
    </Field>
  )
}
