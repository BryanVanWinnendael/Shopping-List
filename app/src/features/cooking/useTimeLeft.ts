import { useEffect, useState } from "react"
import { Timer } from "@/features/cooking/useTimersStore"

const TICK_MS = 250

/** The seconds that are left, 0 when it is done. */
export function useTimeLeft({ endsAt, seconds }: Timer) {
    const [now, setNow] = useState(Date.now)

    useEffect(() => {
        const tick = () => {
            setNow(Date.now())
            if (Date.now() >= endsAt) clearInterval(interval)
        }
        const interval = setInterval(tick, TICK_MS)
        return () => clearInterval(interval)
    }, [endsAt])

    return Math.min(seconds, Math.max(0, Math.ceil((endsAt - now) / 1000)))
}
