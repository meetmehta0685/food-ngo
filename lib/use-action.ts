import { useState, useTransition } from "react"

/**
 * Runs one user-triggered async action and tracks its pending and error state.
 * An action may return a router call to finish with; the action then stays
 * pending until the new page is on screen, so it cannot be sent twice.
 */
export function useAction() {
  const [running, setRunning] = useState(false)
  const [navigating, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const run = async (action: () => Promise<(() => void) | void>) => {
    setRunning(true)
    setError(null)

    try {
      // Only the navigation is a transition: React holds back every other
      // navigation and refresh for as long as an async transition runs.
      const navigate = await action()
      if (navigate) startTransition(navigate)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong. Try again.")
    }

    setRunning(false)
  }

  return { pending: running || navigating, error, run }
}
