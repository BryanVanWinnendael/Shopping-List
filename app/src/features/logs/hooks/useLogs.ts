import { useCallback, useDeferredValue, useMemo, useRef, useState } from "react"
import { useFocusEffect } from "expo-router"
import { logsClient } from "@/features/logs/api"
import { LogEntry, toLogEntries } from "@/features/logs/logView"
import { useHeaderStore } from "@/features/navigation/useHeaderStore"
import { useLoadError } from "@/hooks/useLoadError"
import { Trace } from "@/types/generated/models/trace"

/** "all", "errors", "slow", or the name of a service. */
export type LogFilter = string

/** The user of logs that nobody is known for: of an older version of the app, or the server itself. */
export const UNKNOWN_USER = ""

export type LogUser = { user: string; count: number }

const userOf = (entry: LogEntry) => entry.user ?? UNKNOWN_USER

// The server keeps 1000 lines, so everything fits in a few pages.
const MAX_PAGES = 20

const matches = (entry: LogEntry, filter: LogFilter) => {
    if (filter === "all") return true
    if (filter === "errors") return entry.error
    if (filter === "slow") return entry.slow
    return entry.service === filter
}

/** Loads every log, so searching, filtering and counting are instant and complete. */
export function useLogs() {
    const setHeaderText = useHeaderStore((state) => state.setHeaderText)

    const [entries, setEntries] = useState<LogEntry[]>([])
    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [deleting, setDeleting] = useState(false)
    const [query, setQuery] = useState("")
    const [filter, setFilter] = useState<LogFilter>("all")
    // Null shows everyone.
    const [user, setUser] = useState<string | null>(null)

    const requestRef = useRef(0)
    const hasEntries = useRef(false)
    const { error, onError, clearError } = useLoadError("Couldn't load the logs", !entries.length)

    const show = useCallback(
        (next: LogEntry[]) => {
            hasEntries.current = next.length > 0
            setEntries(next)
            setHeaderText("logs", `${next.length} ${next.length === 1 ? "Log" : "Logs"}`)
        },
        [setHeaderText]
    )

    const load = useCallback(async () => {
        const request = ++requestRef.current
        const isLatest = () => request === requestRef.current
        // The first time, pages show as they come in. After that the list is
        // replaced in one go, so it never shrinks for a moment.
        const isFirstTime = !hasEntries.current
        // New logs move the pages along, which can bring a request twice.
        const traces = new Map<string, Trace>()

        setLoading(true)

        try {
            for (let page = 1; page <= MAX_PAGES; page++) {
                const response = await logsClient.getLogs(page, (code) => isLatest() && onError(code))
                if (!isLatest()) return
                if (!response) {
                    if (page > 1) show(toLogEntries([...traces.values()]))
                    return
                }

                clearError()

                for (const trace of response.traces ?? []) traces.set(trace.traceId, trace)

                const isLast = !response.hasNext || page === MAX_PAGES
                if (isFirstTime || isLast) show(toLogEntries([...traces.values()]))
                if (isLast) return
            }
        } finally {
            if (isLatest()) setLoading(false)
        }
    }, [show, onError, clearError])

    // Every visit shows what happened since the last one.
    useFocusEffect(
        useCallback(() => {
            void load()
        }, [load])
    )

    const refresh = useCallback(async () => {
        setRefreshing(true)
        try {
            await load()
        } finally {
            setRefreshing(false)
        }
    }, [load])

    const deleteLogs = useCallback(async () => {
        setDeleting(true)
        try {
            if (!(await logsClient.deleteLogs())) return
            // Whatever is still loading is from before.
            requestRef.current++
            setLoading(false)
            setFilter("all")
            setUser(null)
            show([])
        } finally {
            setDeleting(false)
        }
    }, [show])

    // Typing stays smooth; the list follows a moment later.
    const search = useDeferredValue(query).trim().toLowerCase()

    const matched = useMemo(
        () => (search ? entries.filter((entry) => entry.searchText.includes(search)) : entries),
        [entries, search]
    )

    /** Everyone in the logs, always in the same order. Empty when no user is known at all. */
    const users = useMemo((): LogUser[] => {
        const names = [...new Set(entries.map(userOf))].sort((a, b) => Number(!a) - Number(!b) || a.localeCompare(b))
        return names.some(Boolean)
            ? names.map((name) => ({ user: name, count: matched.filter((entry) => userOf(entry) === name).length }))
            : []
    }, [entries, matched])

    const [ofUser, found] = useMemo(
        () =>
            user === null
                ? [entries, matched]
                : [entries, matched].map((list) => list.filter((entry) => userOf(entry) === user)),
        [entries, matched, user]
    )
    const visible = useMemo(() => found.filter((entry) => matches(entry, filter)), [found, filter])

    return {
        states: { entries, users, user, ofUser, found, visible, loading, error, refreshing, deleting, query, filter },
        actions: { refresh, deleteLogs, setQuery, setFilter, setUser },
    }
}
