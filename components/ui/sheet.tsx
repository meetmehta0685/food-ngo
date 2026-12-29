import { Dialog } from "@base-ui/react/dialog"
import { XIcon } from "@phosphor-icons/react"
import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"

export const Sheet = Dialog.Root
export const SheetTrigger = Dialog.Trigger

/** A panel that slides in from the right edge. */
export function SheetContent({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <Dialog.Portal>
      <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/60 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
      <Dialog.Popup className="bg-background fixed inset-y-0 right-0 z-50 flex w-[min(88vw,22rem)] flex-col border-l shadow-lg transition-transform duration-200 outline-none data-ending-style:translate-x-full data-starting-style:translate-x-full">
        <div className="flex items-center justify-between gap-3 border-b py-4 pr-4 pl-6">
          <Dialog.Title className="flex items-center gap-2.5 text-xl">{title}</Dialog.Title>
          <Dialog.Close
            render={<Button variant="ghost" size="icon-sm" aria-label="Close navigation" />}
          >
            <XIcon />
          </Dialog.Close>
        </div>
        {children}
      </Dialog.Popup>
    </Dialog.Portal>
  )
}
