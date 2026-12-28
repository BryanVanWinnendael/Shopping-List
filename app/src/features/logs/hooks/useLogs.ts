import { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react"
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query"
import { useFocusEffect } from "expo-router"
import { logsClient } from "@/features/logs/api"
import { LogEntry, toLogEntries } from "@/features/logs/logView"
import { useHeaderCount } from "@/features/navigation/useHeaderCount"
import { useQueryError } from "@/hooks/useQueryError"
import { useRefresh } from "@/hooks/useRefresh"
import { orThrow } from "@/lib/query"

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

const LOGS = ["logs"]

/** Loads every log, so searching, filtering and counting are instant and complete. */
export function useLogs() {
    const client = useQueryClient()
    const query = useInfiniteQuery({
        queryKey: LOGS,
        queryFn: ({ pageParam, signal }) => orThrow(signal, (onError) => logsClient.getLogs(pageParam, onError)),
        initialPageParam: 1,
        getNextPageParam: ({ page, hasNext }) => (hasNext && page < MAX_PAGES ? page + 1 : undefined),
    })
    const { data, refetch, hasNextPage, isFetching, isError, fetchNextPage } = query
    const error = useQueryError(query, "Couldn't load the logs")
    const { refreshing, refresh } = useRefresh(refetch)

    // The first time, pages show as they come in. After that the list is replaced in one go.
    useEffect(() => {
        if (hasNextPage && !isFetching && !isError) void fetchNextPage()
    }, [hasNextPage, isFetching, isError, fetchNextPage])

    // Every visit shows what happened since the last one.
    useFocusEffect(
        useCallback(() => {
            void refetch()
        }, [refetch])
    )

    const entries = useMemo(() => {
        // New logs move the pages along, which can bring a request twice.
        const traces = (data?.pages ?? []).flatMap((page) => page.traces ?? [])
        return toLogEntries([...new Map(traces.map((trace) => [trace.traceId, trace])).values()])
    }, [data])
    useHeaderCount("logs", data ? entries.length : null, "Log")

    const [deleting, setDeleting] = useState(false)
    const [search, setSearch] = useState("")
    const [filter, setFilter] = useState<LogFilter>("all")
    // Null shows everyone.
    const [user, setUser] = useState<string | null>(null)

    const deleteLogs = async () => {
        setDeleting(true)
        if (await logsClient.deleteLogs()) {
            // Whatever is still loading is from before.
            await client.cancelQueries({ queryKey: LOGS })
            client.setQueryData(LOGS, { pages: [], pageParams: [] })
            setFilter("all")
            setUser(null)
        }
        setDeleting(false)
    }

    // Typing stays smooth; the list follows a moment later.
    const wanted = useDeferredValue(search).trim().toLowerCase()

    const matched = useMemo(
        () => (wanted ? entries.filter((entry) => entry.searchText.includes(wanted)) : entries),
        [entries, wanted]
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
        states: {
            entries,
            users,
            user,
            ofUser,
            found,
            visible,
            loading: isFetching,
            error,
            refreshing,
            deleting,
            query: search,
            filter,
        },
        actions: { refresh, deleteLogs, setQuery: setSearch, setFilter, setUser },
    }
}
