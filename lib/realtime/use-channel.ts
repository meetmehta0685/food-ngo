import { Realtime } from "ably"
import { useEffect, useEffectEvent } from "react"

/** Subscribes to an Ably channel for as long as the component is mounted. */
export function useChannel(
  name: string | null,
  onMessage: (data: unknown) => void,
) {
  const handleMessage = useEffectEvent(onMessage)

  useEffect(() => {
    if (!name) {
      return
    }

    let active = true
    const client = new Realtime({ authUrl: "/api/realtime/token", logLevel: 0 })

    client.channels
      .get(name)
      .subscribe((message) => handleMessage(message.data))
      .catch((error) => {
        // Closing a connection that is still attaching also rejects.
        if (active) {
          console.error(`Subscribing to ${name} failed`, error)
        }
      })

    return () => {
      active = false
      client.close()
    }
  }, [name])
}
