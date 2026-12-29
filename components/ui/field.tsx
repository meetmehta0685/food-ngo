import type { ReactNode } from "react"

/** A labelled control. Nesting the control in the label associates the two. */
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex w-full flex-col gap-2 text-sm font-medium">
      {label}
      {children}
    </label>
  )
}

export function FieldSet({
  legend,
  children,
}: {
  legend: string
  children: ReactNode
}) {
  return (
    <fieldset className="flex flex-col gap-4 border-t pt-8 first:border-t-0 first:pt-0">
      <legend className="font-display float-left mb-2 text-2xl">{legend}</legend>
      {children}
    </fieldset>
  )
}
