import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { recipesClient } from "@/features/recipes/api"
import { useRecipesStore } from "@/features/recipes/useRecipesStore"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import { RecipeSummary } from "@/types/generated/models/recipe_summary"
import { useLoadError } from "@/hooks/useLoadError"
import { DEBOUNCE_TIME } from "@/lib/constants"
import { useHeaderStore } from "@/features/navigation/useHeaderStore"
import { FilterStates } from "@/features/recipes/types"
import { ErrorHandler } from "@/lib/http"

/** One row of the list: the title of a section, or a recipe. */
export type RecipeListRow = { type: "section"; title: string } | { type: "recipe"; recipe: RecipeSummary }

/** Without recipes there is no title either. */
const toSection = (title: string, recipes: RecipeSummary[]): RecipeListRow[] =>
    recipes.length
        ? [{ type: "section", title }, ...recipes.map((recipe) => ({ type: "recipe" as const, recipe }))]
        : []

const isSame = (value: string | null | undefined, wanted: string) => value?.toLowerCase() === wanted.toLowerCase()

export function useRecipeList() {
    const recipes = useRecipesStore((state) => state.recipes)
    const hiddenIds = useRecipesStore((state) => state.hiddenIds)
    const favoriteRecipes = useRecipesStore((state) => state.favoriteRecipes)
    const activeFilter = useRecipesStore((state) => state.activeFilter)
    const setRecipes = useRecipesStore((state) => state.setRecipes)
    const setTotal = useRecipesStore((state) => state.setTotal)

    const user = useSettingsStore((state) => state.user)
    const setHeaderText = useHeaderStore((state) => state.setHeaderText)

    const debounceTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)
    const loadingRef = useRef(false)
    const requestRef = useRef(0)

    const [page, setPage] = useState(1)
    const [hasNext, setHasNext] = useState(false)
    const [query, setQuery] = useState("")
    // The first load starts right after the first render; without this "No recipes yet" flashes by.
    const [loading, setLoading] = useState(!!user)
    /** Other results are on their way, so what the list has now no longer fits. */
    const [replacing, setReplacing] = useState(!!user)
    const [refreshing, setRefreshing] = useState(false)
    const [isSearching, setIsSearching] = useState(false)

    const recipeFilters = useMemo<FilterStates>(
        () => ({
            country: activeFilter.country && activeFilter.country !== "Any" ? activeFilter.country : undefined,
            mealType: activeFilter.mealType,
            public: activeFilter.public,
            time: activeFilter.time !== null && activeFilter.time !== undefined ? activeFilter.time : null,
            isSaved: activeFilter.isSaved,
        }),
        [activeFilter.country, activeFilter.mealType, activeFilter.public, activeFilter.time, activeFilter.isSaved]
    )

    const filterKey = useMemo(() => JSON.stringify(recipeFilters), [recipeFilters])

    // Favorites are stored locally, so apply the visible filters
    // and the active search query to them here.
    const favorites = useMemo(() => {
        const { mealType, country, time, isSaved } = recipeFilters
        const search = query.trim().toLowerCase()

        return favoriteRecipes.filter(
            (recipe) =>
                (recipeFilters.public || !recipe.public) &&
                (!isSaved || recipe.isSaved) &&
                (mealType === "Any" || isSame(recipe.mealType, mealType)) &&
                (!country || isSame(recipe.country, country)) &&
                (time == null || Number(recipe.time) <= time) &&
                (recipe.title ?? "").toLowerCase().includes(search)
        )
    }, [favoriteRecipes, recipeFilters, query])

    const sections = useMemo(() => {
        const favoriteIds = new Set(favorites.map((recipe) => recipe.id))
        const others = recipes.filter(({ id }) => !favoriteIds.has(id) && !hiddenIds.includes(id))

        return [
            ...toSection("Favorite Recipes", favorites),
            ...toSection(
                "My Recipes",
                others.filter((recipe) => recipe.user === user)
            ),
            ...toSection(
                "Public Recipes",
                others.filter((recipe) => recipe.user !== user)
            ),
        ]
    }, [recipes, hiddenIds, favorites, user])

    const { error, onError, clearError } = useLoadError("Couldn't load the recipes", !sections.length)

    // Loads one page of the list or of a search. A first page always goes out and
    // replaces whatever is still loading, so quick filter changes end on the last one.
    const load = useCallback(
        async (searchQuery: string, pageNumber: number) => {
            if (!user || (pageNumber > 1 && loadingRef.current)) return

            if (pageNumber === 1 && debounceTimeout.current) clearTimeout(debounceTimeout.current)

            const request = ++requestRef.current
            const isLatest = () => request === requestRef.current

            loadingRef.current = true
            setLoading(true)

            try {
                const showIfLatest: ErrorHandler = (code) => isLatest() && onError(code)
                const response = searchQuery
                    ? await recipesClient.searchRecipes(user, pageNumber, searchQuery, recipeFilters, showIfLatest)
                    : await recipesClient.getRecipes(user, pageNumber, recipeFilters, showIfLatest)

                if (!isLatest()) return
                if (!response) {
                    setTotal(null)
                    return
                }

                clearError()
                setPage(response.page)
                setHasNext(response.hasNext)
                setTotal(response.total)
                setHeaderText("recipes", `${response.total} Recipes`)

                if (pageNumber === 1) {
                    setRecipes(response.recipes)
                } else {
                    setRecipes((previous) => [...previous, ...response.recipes])
                }
            } finally {
                if (isLatest()) {
                    loadingRef.current = false
                    setLoading(false)
                    setReplacing(false)
                }
            }
        },
        [user, recipeFilters, setRecipes, setTotal, setHeaderText, onError, clearError]
    )

    /** Without the old results a failed search shows its error, not recipes for another word. */
    const startReplacing = useCallback(() => {
        if (!user) return setReplacing(false)

        setReplacing(true)
        setRecipes([])
        setHasNext(false)
    }, [user, setRecipes])

    const getRecipes = useCallback((pageNumber = 1) => load("", pageNumber), [load])

    const search = useCallback(
        async (searchQuery: string, pageNumber = 1) => {
            const trimmedQuery = searchQuery.trim()

            if (pageNumber === 1) {
                setQuery(trimmedQuery)
                setIsSearching(!!trimmedQuery)
            }

            await load(trimmedQuery, pageNumber)
        },
        [load]
    )

    const getNextPage = useCallback(async () => {
        if (loading || !hasNext) return

        if (isSearching) {
            await search(query, page + 1)
        } else {
            await getRecipes(page + 1)
        }
    }, [loading, hasNext, isSearching, query, page, search, getRecipes])

    const updateQuery = useCallback(
        (nextQuery: string) => {
            setQuery(nextQuery)
            if (!user) return

            // Shows right away that something happens, and stops what was still loading.
            requestRef.current++
            loadingRef.current = true
            setLoading(true)
            startReplacing()

            if (debounceTimeout.current) {
                clearTimeout(debounceTimeout.current)
            }

            debounceTimeout.current = setTimeout(() => {
                void search(nextQuery, 1)
            }, DEBOUNCE_TIME)
        },
        [user, search, startReplacing]
    )

    const refresh = useCallback(async () => {
        setRefreshing(true)

        try {
            if (isSearching && query.trim()) {
                await search(query, 1)
            } else {
                await getRecipes(1)
            }
        } finally {
            setRefreshing(false)
        }
    }, [isSearching, query, search, getRecipes])

    // Initial load and reload whenever active filters change.
    useEffect(() => {
        startReplacing()

        if (query.trim()) {
            void search(query, 1)
        } else {
            void getRecipes(1)
        }
    }, [filterKey, getRecipes, search, startReplacing])

    useEffect(() => {
        return () => {
            if (debounceTimeout.current) {
                clearTimeout(debounceTimeout.current)
            }
        }
    }, [])

    return {
        states: {
            sections,
            refreshing,
            loading,
            replacing,
            error,
            query,
        },
        actions: {
            refresh,
            getNextPage,
            updateQuery,
        },
    }
}
