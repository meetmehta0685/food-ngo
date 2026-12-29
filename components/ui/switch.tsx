import { Switch as SwitchPrimitive } from "@base-ui/react/switch"

export function Switch(props: SwitchPrimitive.Root.Props) {
  return (
    <SwitchPrimitive.Root
      className="data-checked:bg-primary data-unchecked:bg-input focus-visible:ring-ring focus-visible:ring-offset-2 relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors outline-none after:absolute after:-inset-3 focus-visible:ring-2 data-disabled:opacity-50"
      {...props}
    >
      <SwitchPrimitive.Thumb className="bg-background size-4 rounded-full transition-transform data-checked:translate-x-4" />
    </SwitchPrimitive.Root>
  )
}
