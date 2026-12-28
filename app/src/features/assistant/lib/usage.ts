import { useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { assistantClient } from "@/features/assistant/api"
import { orThrow, queryClient } from "@/lib/query"

const USAGE = ["assistant", "usage"]

/** After an answer, there is one less left. */
export const reloadAiUsage = () => queryClient.invalidateQueries({ queryKey: USAGE })

/** How much AI is left today, for everyone together: all phones share the keys of the server. */
export function useAiUsage(enabled = true) {
    const { data, dataUpdatedAt } = useQuery({
        queryKey: USAGE,
        queryFn: ({ signal }) => orThrow(signal, assistantClient.getUsage),
        staleTime: 60_000,
        enabled,
    })
    const isBusy = !!data && data.mainBusyMs > 0

    // Every second, so "back in" counts down.
    const [now, setNow] = useState(() => Date.now())
    useEffect(() => {
        if (!isBusy) return
        const timer = setInterval(() => setNow(Date.now()), 1000)
        return () => clearInterval(timer)
    }, [isBusy])

    if (!data) return null

    const passed = Math.max(0, now - dataUpdatedAt)
    const left = data.left ?? null
    const mainBusyMs = Math.max(0, data.mainBusyMs - passed)
    const busyMs = Math.max(0, data.busyMs - passed)
    return {
        hasKey: data.hasKey,
        left,
        limit: data.limit ?? 0,
        /** How long the main AI can't answer. */
        mainBusyMs,
        /** The same for the backup too. */
        busyMs,
        isBackupUsed: busyMs === 0 && (mainBusyMs > 0 || left === 0),
    }
}

export const formatCount = (value: number) => value.toLocaleString("en-US")

/** 45000 -> "45s", 312000 -> "6m", 18720000 -> "5h 12m". */
export const formatDuration = (ms: number) => {
    const seconds = Math.max(0, Math.ceil(ms / 1000))
    if (seconds < 60) return `${seconds}s`
    const minutes = Math.ceil(seconds / 60)
    if (minutes < 60) return `${minutes}m`
    const rest = minutes % 60
    return `${Math.floor(minutes / 60)}h${rest ? ` ${rest}m` : ""}`
}
