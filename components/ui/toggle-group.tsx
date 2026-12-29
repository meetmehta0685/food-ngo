import { Toggle } from "@base-ui/react/toggle"
import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group"
import type { Icon } from "@phosphor-icons/react"

import { cn } from "@/lib/utils"

/** A row of buttons of which at most one is pressed. */
export function ToggleGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string
  options: { value: T; label: string; icon: Icon }[]
  value: T | null
  onChange: (value: T) => void
  className?: string
}) {
  return (
    <ToggleGroupPrimitive
      aria-label={label}
      value={value === null ? [] : [value]}
      onValueChange={([next]) => {
        // Pressing the active button would clear it; keep the choice instead.
        if (next) onChange(next)
      }}
      className={cn("grid gap-2", className)}
    >
      {options.map(({ value, label, icon: Icon }) => (
        <Toggle
          key={value}
          value={value}
          className="border-input hover:bg-muted focus-visible:ring-ring data-pressed:bg-foreground data-pressed:text-background inline-flex min-h-11 items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-2"
        >
          <Icon className="size-4 shrink-0" />
          {label}
        </Toggle>
      ))}
    </ToggleGroupPrimitive>
  )
}
