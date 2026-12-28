import { useCallback, useMemo } from "react"
import { InfiniteData, useInfiniteQuery, useQueryClient } from "@tanstack/react-query"
import { useQueryError } from "@/hooks/useQueryError"
import { useRefresh } from "@/hooks/useRefresh"
import { ErrorHandler } from "@/lib/http"
import { orThrow } from "@/lib/query"

type Options<Page> = {
    /** Everything the answer depends on. */
    queryKey: unknown[]
    ask: (page: number, onError: ErrorHandler) => Promise<Page | null>
    firstPage?: number
    /** Undefined after the last page. */
    nextPage: (last: Page) => number | undefined
    /** The user is still typing or tapping, so what is there no longer fits. */
    waiting: boolean
    enabled?: boolean
    /** What to tell when it fails, like "Couldn't load the recipes". */
    title: string
    /** The screen has something to show without this. */
    showsMore?: boolean
    staleTime?: number
}

/** A list that loads page by page. Another key starts a new list, and stops what was still loading. */
export function usePagedQuery<Page>({
    queryKey,
    ask,
    firstPage = 1,
    nextPage,
    waiting,
    enabled = true,
    title,
    showsMore,
    staleTime,
}: Options<Page>) {
    const client = useQueryClient()
    const query = useInfiniteQuery({
        queryKey,
        queryFn: ({ pageParam, signal }) => orThrow(signal, (onError) => ask(pageParam, onError)),
        initialPageParam: firstPage,
        getNextPageParam: nextPage,
        enabled: enabled && !waiting,
        staleTime,
    })
    const { data, refetch, hasNextPage, isFetching, fetchNextPage } = query

    const error = useQueryError(query, title, showsMore)
    const pages = useMemo(() => (waiting ? [] : (data?.pages ?? [])), [waiting, data])

    const hash = JSON.stringify(queryKey)
    const { refreshing, refresh } = useRefresh(
        useCallback(() => {
            // Only the first page again, however far the user came.
            client.setQueryData<InfiniteData<Page, number>>(
                JSON.parse(hash),
                (current) => current && { pages: current.pages.slice(0, 1), pageParams: current.pageParams.slice(0, 1) }
            )
            return refetch()
        }, [client, hash, refetch])
    )

    const getNextPage = useCallback(() => {
        if (hasNextPage && !isFetching) void fetchNextPage()
    }, [hasNextPage, isFetching, fetchNextPage])

    return {
        pages,
        error: waiting ? null : error,
        loadingMore: query.isFetchingNextPage,
        /** Nothing that fits is there yet: the placeholder shows. */
        replacing: enabled && (waiting || query.isPending),
        refreshing,
        refresh,
        getNextPage,
    }
}
