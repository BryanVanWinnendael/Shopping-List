import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { onlineRecipesClient } from "@/features/online-recipes/api"
import { OnlineRecipe } from "@/types/generated/models/online_recipe"
import { useHeaderStore } from "@/features/navigation/useHeaderStore"
import { useViewLaterStore } from "@/features/online-recipes/useViewLaterStore"
import { useLoadError } from "@/hooks/useLoadError"
import { ErrorHandler } from "@/lib/http"
import { OnlineRecipeFilter } from "@/types/generated/models/online_recipe_filter"

// View-later recipes always sit at the top, even if their page isn't loaded yet.
// While searching, only pinned recipes that match the search float up.
const pinFirst = (recipes: OnlineRecipe[], pinnedRecipes: OnlineRecipe[], isSearching: boolean) => {
    if (!pinnedRecipes.length) return recipes

    const pinned = new Set(pinnedRecipes.map((recipe) => recipe.url))
    const top = isSearching ? recipes.filter((recipe) => pinned.has(recipe.url)) : pinnedRecipes

    return [...top, ...recipes.filter((recipe) => !pinned.has(recipe.url))]
}

export const NO_FILTER: OnlineRecipeFilter = { kitchens: [], courses: [], dishes: [], specials: [] }

const RELOAD_DELAY = 500

/**
 * @param requestedQuery Search to run on open, e.g. from the assistant's "Search more".
 * @param requestId Changes for every request, so the same search can run again.
 */
export default function useOnlineRecipes(requestedQuery?: string, requestId?: string) {
    const setHeaderText = useHeaderStore((state) => state.setHeaderText)
    const viewLater = useViewLaterStore((state) => state.recipes)

    const [recipes, setRecipes] = useState<OnlineRecipe[]>([])
    const [page, setPage] = useState(0)
    const [maxPages, setMaxPages] = useState(0)
    const [totalRecipes, setTotalRecipes] = useState<number | null>(null)

    // The first load starts right after the first render.
    const [loading, setLoading] = useState(true)
    /** Other results are on their way, so what the list has now no longer fits. */
    const [replacing, setReplacing] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [style, setStyle] = useState<"list" | "grid">("list")

    const [query, setQuery] = useState("")
    const [isSearching, setIsSearching] = useState(false)
    const [filter, setFilter] = useState<OnlineRecipeFilter>(NO_FILTER)

    const { error, onError, clearError } = useLoadError(
        "Couldn't load the recipes",
        !recipes.length && !viewLater.length
    )

    // What the next request asks for; refs, so loading never works with an old value.
    const queryRef = useRef("")
    const filterRef = useRef(filter)

    const reloadTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
    const loadingRef = useRef(false)
    const searchingRef = useRef(false)
    const requestRef = useRef(0)

    const setLoadingState = useCallback((value: boolean) => {
        loadingRef.current = value
        setLoading(value)
    }, [])

    // Loads the given page, or starts over without one. Only the latest request
    // counts, so an answer that arrives late can't replace a newer one.
    const load = useCallback(
        async (nextPage?: number) => {
            const isFirst = nextPage === undefined
            if (!isFirst && loadingRef.current) return

            const request = ++requestRef.current
            const isLatest = () => request === requestRef.current
            const search = queryRef.current.trim()

            if (isFirst) {
                if (reloadTimer.current) clearTimeout(reloadTimer.current)
                // Leaving a search: its results aren't the start of the full list.
                if (searchingRef.current && !search) {
                    setRecipes([])
                    setHeaderText("online-recipes", null)
                }
                searchingRef.current = !!search
                setIsSearching(!!search)
            }
            setLoadingState(true)

            try {
                const showIfLatest: ErrorHandler = (code) => isLatest() && onError(code)
                // Searches count pages from 1, the full list from 0.
                const response = search
                    ? await onlineRecipesClient.searchOnlineRecipes(
                          search,
                          filterRef.current,
                          nextPage ?? 1,
                          showIfLatest
                      )
                    : await onlineRecipesClient.getOnlineRecipes(filterRef.current, nextPage ?? 0, showIfLatest)

                if (!response || !isLatest()) return

                clearError()
                setPage(response.page)
                setMaxPages(response.maxPages)
                setTotalRecipes(response.totalRecipes)
                setHeaderText("online-recipes", `${response.totalRecipes} Recipes`)
                const found = response.recipes ?? []
                setRecipes((previous) => (isFirst ? found : [...previous, ...found]))
            } finally {
                if (isLatest()) {
                    setLoadingState(false)
                    setReplacing(false)
                }
            }
        },
        [setHeaderText, setLoadingState, onError, clearError]
    )

    // Every request goes to another website, so wait until the typing or tapping stops.
    const reloadSoon = useCallback(() => {
        requestRef.current++
        setLoadingState(true)
        setReplacing(true)
        // Without the old results a failed search shows its error, not recipes for another word.
        setRecipes([])
        setMaxPages(0)
        setTotalRecipes(null)

        if (reloadTimer.current) clearTimeout(reloadTimer.current)
        reloadTimer.current = setTimeout(() => void load(), RELOAD_DELAY)
    }, [load, setLoadingState])

    useEffect(
        () => () => {
            if (reloadTimer.current) clearTimeout(reloadTimer.current)
        },
        []
    )

    const getNextPage = useCallback(async () => {
        if (page >= maxPages - 1) return
        await load(page + 1)
    }, [page, maxPages, load])

    const setFilters = useCallback(
        (next: OnlineRecipeFilter) => {
            filterRef.current = next
            setFilter(next)
            reloadSoon()
        },
        [reloadSoon]
    )

    const updateQuery = useCallback(
        (next: string) => {
            queryRef.current = next
            setQuery(next)
            reloadSoon()
        },
        [reloadSoon]
    )

    // Reload the first page of whatever is currently shown (search or browse).
    const refresh = useCallback(async () => {
        setRefreshing(true)

        try {
            await load()
        } finally {
            setRefreshing(false)
        }
    }, [load])

    // The first load, and every search the assistant asks for.
    const startedRef = useRef(false)

    useEffect(() => {
        const requested = requestedQuery?.trim()
        if (!requested && startedRef.current) return
        startedRef.current = true

        if (requested) {
            // Same results as the assistant's search: no filters.
            filterRef.current = NO_FILTER
            setFilter(NO_FILTER)
            queryRef.current = requested
            setQuery(requested)
            setReplacing(true)
        }
        void load()
    }, [requestedQuery, requestId, load])

    const orderedRecipes = useMemo(() => pinFirst(recipes, viewLater, isSearching), [recipes, viewLater, isSearching])

    return {
        states: {
            recipes: orderedRecipes,
            page,
            maxPages,
            totalRecipes,
            loading,
            replacing,
            error,
            refreshing,
            style,
            query,
            isSearching,
            filter,
            filtered: Object.values(filter).some((values) => values.length > 0),
        },
        actions: {
            getNextPage,
            refresh,
            setStyle,
            updateQuery,
            setFilters,
            clearFilters: () => setFilters(NO_FILTER),
        },
    }
}
