import { useEffect, useMemo, useState } from "react"
import { useHeaderCount } from "@/features/navigation/useHeaderCount"
import { onlineRecipesClient } from "@/features/online-recipes/api"
import { useViewLaterStore } from "@/features/online-recipes/useViewLaterStore"
import { useDebounced } from "@/hooks/useDebounced"
import { usePagedQuery } from "@/hooks/usePagedQuery"
import { OnlineRecipe } from "@/types/generated/models/online_recipe"
import { OnlineRecipeFilter } from "@/types/generated/models/online_recipe_filter"

export const NO_FILTER: OnlineRecipeFilter = { kitchens: [], courses: [], dishes: [], specials: [] }

// Every request goes to another website, so wait until the typing or tapping stops.
const RELOAD_DELAY = 500
const FRESH_MS = 5 * 60 * 1000

// View-later recipes always sit at the top, even if their page isn't loaded yet.
// While searching, only pinned recipes that match the search float up.
const pinFirst = (recipes: OnlineRecipe[], pinnedRecipes: OnlineRecipe[], isSearching: boolean) => {
    if (!pinnedRecipes.length) return recipes

    const pinned = new Set(pinnedRecipes.map((recipe) => recipe.url))
    const top = isSearching ? recipes.filter((recipe) => pinned.has(recipe.url)) : pinnedRecipes

    return [...top, ...recipes.filter((recipe) => !pinned.has(recipe.url))]
}

/**
 * @param requestedQuery Search to run on open, e.g. from the assistant's "Search more".
 * @param requestId Changes for every request, so the same search can run again.
 */
export default function useOnlineRecipes(requestedQuery = "", requestId?: string) {
    const viewLater = useViewLaterStore((state) => state.recipes)
    const [style, setStyle] = useState<"list" | "grid">("list")

    const requested = requestedQuery.trim()
    const [query, setQuery] = useState(requested)
    const [filter, setFilter] = useState(NO_FILTER)

    useEffect(() => {
        if (!requested) return
        // Same results as the assistant's search: no filters.
        setQuery(requested)
        setFilter(NO_FILTER)
    }, [requested, requestId])

    const typed = query.trim()
    const wanted = useMemo(() => ({ search: typed, filter }), [typed, filter])
    const asked = useDebounced(wanted, RELOAD_DELAY)
    const { search } = asked

    const { pages, ...list } = usePagedQuery({
        queryKey: ["online-recipes", "lists", asked],
        ask: (page, onError) =>
            search
                ? onlineRecipesClient.searchOnlineRecipes(search, asked.filter, page, onError)
                : onlineRecipesClient.getOnlineRecipes(asked.filter, page, onError),
        // Searches count pages from 1, the full list from 0.
        firstPage: search ? 1 : 0,
        nextPage: ({ page, maxPages }) => (page < maxPages - 1 ? page + 1 : undefined),
        waiting: asked !== wanted,
        title: "Couldn't load the recipes",
        showsMore: !search && viewLater.length > 0,
        staleTime: FRESH_MS,
    })

    const recipes = useMemo(
        () =>
            pinFirst(
                pages.flatMap((page) => page.recipes ?? []),
                viewLater,
                !!search
            ),
        [pages, viewLater, search]
    )

    const total = pages.length ? pages[pages.length - 1].totalRecipes : null
    useHeaderCount("online-recipes", total, "Recipe")

    return {
        ...list,
        recipes,
        total,
        style,
        setStyle,
        query,
        setQuery,
        filter,
        setFilter,
        isFiltered: Object.values(filter).some((values) => values.length > 0),
    }
}
