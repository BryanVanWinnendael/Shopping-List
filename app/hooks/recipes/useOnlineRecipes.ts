import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { onlineRecipesClient } from "@/lib/online-recipes"
import { OnlineRecipe } from "@/types/generated/models/online_recipe"
import { useHeaderStore } from "@/stores/useHeaderStore"
import { useViewLaterStore } from "@/stores/useViewLaterStore"
import { OnlineRecipeFilter } from "@/types/generated/models/online_recipe_filter"

// View-later recipes always sit at the top, even if their page isn't loaded yet.
// While searching, only pinned recipes that match the search float up.
const pinFirst = (recipes: OnlineRecipe[], pinnedRecipes: OnlineRecipe[], isSearching: boolean) => {
    if (!pinnedRecipes.length) return recipes

    const pinned = new Set(pinnedRecipes.map((recipe) => recipe.url))
    const top = isSearching ? recipes.filter((recipe) => pinned.has(recipe.url)) : pinnedRecipes

    return [...top, ...recipes.filter((recipe) => !pinned.has(recipe.url))]
}

const NO_FILTER: OnlineRecipeFilter = { kitchens: [], courses: [], dishes: [], specials: [] }

/**
 * @param requestedQuery Search to run on open, e.g. from the assistant's "Search more".
 * @param requestId Changes for every request, so the same search can run again.
 */
export default function useOnlineRecipes(requestedQuery?: string, requestId?: string) {
    const { setHeaderText } = useHeaderStore()
    const viewLater = useViewLaterStore((state) => state.recipes)

    const debounceTimeout = useRef<NodeJS.Timeout | null>(null)
    const loadingRef = useRef(false)
    // Set as soon as a search starts, so a browse page that arrives later can't replace its results.
    const searchingRef = useRef(false)

    const [recipes, setRecipes] = useState<OnlineRecipe[]>([])
    const [page, setPage] = useState(0)
    const [maxPages, setMaxPages] = useState(0)
    const [totalRecipes, setTotalRecipes] = useState(0)

    const [loading, setLoading] = useState(false)
    const [refreshing, setRefreshing] = useState(false)
    const [style, setStyle] = useState<"list" | "grid">("list")

    const [query, setQuery] = useState("")
    const [isSearching, setIsSearching] = useState(false)
    const [filter, setFilter] = useState<OnlineRecipeFilter>({
        kitchens: [],
        courses: [],
        dishes: [],
        specials: [],
    })

    // Read through a ref so getPage/search keep a stable identity: they run in the
    // mount effect below, so depending on state here would refetch on every toggle.
    const filterRef = useRef<OnlineRecipeFilter>(filter)

    const setLoadingState = (value: boolean) => {
        loadingRef.current = value
        setLoading(value)
    }

    const getPage = useCallback(
        async (pageNumber: number) => {
            if (loadingRef.current) return
            if (isSearching) return

            setLoadingState(true)

            try {
                const response = await onlineRecipesClient.getOnlineRecipes(filterRef.current, pageNumber)

                if (response && !searchingRef.current) {
                    setPage(response.page)
                    setMaxPages(response.maxPages)
                    setTotalRecipes(response.totalRecipes)
                    setHeaderText("online-recipes", `${response.totalRecipes} Recipes`)

                    if (pageNumber === 0) {
                        setRecipes(response.recipes)
                    } else {
                        setRecipes((prev) => [...prev, ...response.recipes])
                    }
                }
            } finally {
                setLoadingState(false)
            }
        },
        [isSearching, setHeaderText]
    )

    const search = useCallback(
        async (q: string, pageNumber = 1, force = false) => {
            if (loadingRef.current && !force) return

            if (!q.trim()) {
                searchingRef.current = false
                setQuery("")
                setIsSearching(false)
                setHeaderText("online-recipes", null)
                setRecipes([])
                await getPage(0)
                return
            }

            setLoadingState(true)
            searchingRef.current = true
            setIsSearching(true)
            setQuery(q)

            try {
                const response = await onlineRecipesClient.searchOnlineRecipes(q, filterRef.current, pageNumber)

                if (response) {
                    setPage(response.page)
                    setMaxPages(response.maxPages)
                    setTotalRecipes(response.totalRecipes)
                    setHeaderText("online-recipes", `${response.totalRecipes} Recipes`)

                    if (pageNumber === 1) {
                        setRecipes(response.recipes)
                    } else {
                        setRecipes((prev) => [...prev, ...response.recipes])
                    }
                }
            } finally {
                setLoadingState(false)
            }
        },
        [getPage, setHeaderText]
    )

    const getNextPage = useCallback(async () => {
        if (loadingRef.current) return
        if (page >= maxPages - 1) return

        if (isSearching) {
            await search(query, page + 1)
        } else {
            await getPage(page + 1)
        }
    }, [page, maxPages, isSearching, query, search, getPage])

    // Reload from the first page so the current filters apply to the whole list.
    const applyFilter = useCallback(
        (next: OnlineRecipeFilter) => {
            filterRef.current = next
            setFilter(next)

            if (isSearching) {
                search(query, 1)
            } else {
                getPage(0)
            }
        },
        [isSearching, query, search, getPage]
    )

    const updateQuery = (q: string) => {
        setQuery(q)

        if (debounceTimeout.current) {
            clearTimeout(debounceTimeout.current)
        }

        debounceTimeout.current = setTimeout(async () => {
            await search(q, 1)
        }, 500)
    }

    // Reload the first page of whatever is currently shown (search or browse).
    const refresh = useCallback(async () => {
        setRefreshing(true)

        try {
            if (isSearching) {
                await search(query, 1)
            } else {
                await getPage(0)
            }
        } finally {
            setRefreshing(false)
        }
    }, [isSearching, query, search, getPage])

    // A requested search loads instead of the first page.
    const requestedRef = useRef(requestedQuery)

    useEffect(() => {
        if (requestedRef.current) return
        getPage(0)
    }, [getPage])

    useEffect(() => {
        const q = requestedQuery?.trim()
        if (!q) return
        requestedRef.current = q
        // Same results as the assistant's search: no filters.
        filterRef.current = NO_FILTER
        setFilter(NO_FILTER)
        void search(q, 1, true)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [requestedQuery, requestId])

    const orderedRecipes = useMemo(() => pinFirst(recipes, viewLater, isSearching), [recipes, viewLater, isSearching])

    return {
        states: {
            recipes: orderedRecipes,
            page,
            maxPages,
            totalRecipes,
            loading,
            refreshing,
            style,
            query,
            isSearching,
            filter,
        },
        actions: {
            getNextPage,
            refresh,
            setStyle,
            search,
            updateQuery,
            setFilters: applyFilter,
        },
    }
}
