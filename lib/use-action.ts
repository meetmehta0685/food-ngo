import { useState, useTransition } from "react"

/**
 * Runs one user-triggered async action and tracks its pending and error state.
 * An action may return a router call to finish with; the action then stays
 * pending until the new page is on screen, so it cannot be sent twice.
 */
export function useAction() {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const run = (action: () => Promise<(() => void) | void>) => {
    setError(null)
    startTransition(async () => {
      try {
        const navigate = await action()
        if (navigate) startTransition(navigate)
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Something went wrong. Try again.")
      }
    })
  }

  return { pending, error, run }
}
