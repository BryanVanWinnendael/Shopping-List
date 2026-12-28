import { useMemo, useState } from "react"
import { useHeaderCount } from "@/features/navigation/useHeaderCount"
import { recipesClient } from "@/features/recipes/api"
import { recipeListKey } from "@/features/recipes/recipeQueries"
import { FilterStates } from "@/features/recipes/types"
import { useRecipesStore } from "@/features/recipes/useRecipesStore"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import { useDebounced } from "@/hooks/useDebounced"
import { usePagedQuery } from "@/hooks/usePagedQuery"
import { DEBOUNCE_TIME } from "@/lib/constants"
import { RecipeSummary } from "@/types/generated/models/recipe_summary"

/** One row of the list: the title of a section, or a recipe. */
export type RecipeListRow = { type: "section"; title: string } | { type: "recipe"; recipe: RecipeSummary }

/** Without recipes there is no title either. */
const toSection = (title: string, recipes: RecipeSummary[]): RecipeListRow[] =>
    recipes.length
        ? [{ type: "section", title }, ...recipes.map((recipe) => ({ type: "recipe" as const, recipe }))]
        : []

const isSame = (value: string | null | undefined, wanted: string) => value?.toLowerCase() === wanted.toLowerCase()

/** Favorites are stored on the phone, so the filters and the search are applied to them here. */
const filterFavorites = (recipes: RecipeSummary[], filters: FilterStates, search: string) =>
    recipes.filter(
        (recipe) =>
            (filters.public || !recipe.public) &&
            (!filters.isSaved || recipe.isSaved) &&
            (filters.mealType === "Any" || isSame(recipe.mealType, filters.mealType)) &&
            (!filters.country || isSame(recipe.country, filters.country)) &&
            (filters.time == null || Number(recipe.time) <= filters.time) &&
            (recipe.title ?? "").toLowerCase().includes(search.toLowerCase())
    )

export function useRecipeList() {
    const user = useSettingsStore((state) => state.user)
    const { hiddenIds, favoriteRecipes, activeFilter } = useRecipesStore()

    const [query, setQuery] = useState("")
    const typed = query.trim()
    const search = useDebounced(typed, DEBOUNCE_TIME)

    const filters = useMemo<FilterStates>(() => {
        const { country, mealType, public: isPublic, time, isSaved } = activeFilter
        return {
            country: country && country !== "Any" ? country : undefined,
            mealType,
            public: isPublic,
            time: time ?? null,
            isSaved,
        }
    }, [activeFilter])

    const favorites = useMemo(() => filterFavorites(favoriteRecipes, filters, typed), [favoriteRecipes, filters, typed])

    const { pages, ...list } = usePagedQuery({
        queryKey: recipeListKey(user, filters, search),
        ask: (page, onError) =>
            search
                ? recipesClient.searchRecipes(user!, page, search, filters, onError)
                : recipesClient.getRecipes(user!, page, filters, onError),
        nextPage: ({ page, hasNext }) => (hasNext ? page + 1 : undefined),
        waiting: search !== typed,
        enabled: !!user,
        title: "Couldn't load the recipes",
        showsMore: favorites.length > 0,
    })

    // A new recipe moves the pages along, which can bring one twice.
    const recipes = useMemo(
        () => [...new Map(pages.flatMap((page) => page.recipes).map((recipe) => [recipe.id, recipe])).values()],
        [pages]
    )

    const sections = useMemo(() => {
        const favoriteIds = new Set(favorites.map((recipe) => recipe.id))
        const others = recipes.filter(({ id }) => !favoriteIds.has(id) && !hiddenIds.includes(id))
        const isMine = (recipe: RecipeSummary) => recipe.user === user

        return [
            ...toSection("Favorite Recipes", favorites),
            ...toSection("My Recipes", others.filter(isMine)),
            ...toSection(
                "Public Recipes",
                others.filter((recipe) => !isMine(recipe))
            ),
        ]
    }, [recipes, hiddenIds, favorites, user])

    const hiddenCount = recipes.filter(({ id }) => hiddenIds.includes(id)).length
    const total = pages.length ? pages[pages.length - 1].total - hiddenCount : null
    useHeaderCount("recipes", total, "Recipe")

    return { ...list, sections, total, query, setQuery }
}
