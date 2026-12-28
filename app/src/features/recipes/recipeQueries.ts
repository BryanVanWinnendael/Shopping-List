import { InfiniteData, queryOptions, useQuery } from "@tanstack/react-query"
import { recipesClient } from "@/features/recipes/api"
import { FilterStates } from "@/features/recipes/types"
import { useRecipesStore } from "@/features/recipes/useRecipesStore"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import { orThrow, queryClient } from "@/lib/query"
import { User } from "@/types"
import { RecipesResponse } from "@/types/generated/contracts/recipes"
import { Recipe } from "@/types/generated/models/recipe"
import { RecipeSummary } from "@/types/generated/models/recipe_summary"

// The recipes that the app loaded, and how a change of the user gets into them right away.

type RecipePages = InfiniteData<RecipesResponse, number>

const LISTS = ["recipes", "lists"]
const MINE = ["recipes", "mine"]
const FRESH_MS = 5 * 60 * 1000

export const recipeListKey = (user: User | null, filters: FilterStates, search: string) => [
    ...LISTS,
    user,
    filters,
    search,
]

const userRecipesQuery = (user: User | null) =>
    queryOptions({
        queryKey: [...MINE, user],
        queryFn: async ({ signal }) =>
            sortByTitle(await orThrow(signal, (onError) => recipesClient.getUserRecipes(user!, onError))),
        enabled: !!user,
        staleTime: FRESH_MS,
    })

export const recipeQuery = (id: string) =>
    queryOptions({
        queryKey: ["recipes", "details", id],
        queryFn: ({ signal }) => orThrow(signal, (onError) => recipesClient.getRecipe(id, onError)),
    })

const NO_RECIPES: RecipeSummary[] = []

/** The recipes that the user made. */
export const useUserRecipes = () =>
    useQuery(userRecipesQuery(useSettingsStore((state) => state.user))).data ?? NO_RECIPES

/** The same outside a component: what is loaded so far. */
export const getUserRecipes = () =>
    queryClient.getQueryData(userRecipesQuery(useSettingsStore.getState().user).queryKey) ?? NO_RECIPES

/** Loads them when that didn't happen yet. Throws when it fails. */
export async function loadUserRecipes() {
    const { user } = useSettingsStore.getState()
    if (user) await queryClient.ensureQueryData(userRecipesQuery(user))
}

/** The recipes in the list that is on screen, or in every list that was. */
export const getListedRecipes = (type: "active" | "all") =>
    queryClient
        .getQueriesData<RecipePages>({ queryKey: LISTS, type })
        .flatMap(([, data]) => data?.pages.flatMap((page) => page.recipes) ?? [])

/** Every recipe the app knows, once. */
export const getKnownRecipes = () => [
    ...new Map(
        [...getListedRecipes("all"), ...useRecipesStore.getState().favoriteRecipes, ...getUserRecipes()]
            .filter((recipe) => recipe.id)
            .map((recipe) => [recipe.id, recipe])
    ).values(),
]

// ---- After a change

/** Shows a new recipe, and the list scrolls to it. */
export function addRecipe(recipe: Recipe) {
    const summary = toSummary(recipe)
    changeLists((pages) =>
        pages.map((page, index) => ({
            ...page,
            total: page.total + 1,
            recipes: index === 0 ? sortByTitle([...page.recipes, summary]) : page.recipes,
        }))
    )
    changeMine((recipes) => sortByTitle([...recipes, summary]))
    // The lists show their changes a moment later, and only then there is something to scroll to.
    setTimeout(() => useRecipesStore.setState({ lastCreatedId: recipe.id }))
}

export function changeRecipe(recipe: Recipe) {
    const summary = toSummary(recipe)
    const replace = (recipes: RecipeSummary[]) =>
        recipes.some(({ id }) => id === recipe.id)
            ? sortByTitle(recipes.map((item) => (item.id === recipe.id ? summary : item)))
            : recipes

    changeLists((pages) => pages.map((page) => ({ ...page, recipes: replace(page.recipes) })))
    changeMine(replace)
    queryClient.setQueryData(recipeQuery(recipe.id).queryKey, recipe)

    // Those are stored too, or the old version comes back on restart.
    const { favoriteRecipes, setFavoriteRecipes } = useRecipesStore.getState()
    if (favoriteRecipes.some(({ id }) => id === recipe.id)) {
        void setFavoriteRecipes(favoriteRecipes.map((item) => (item.id === recipe.id ? summary : item)))
    }
}

export function removeRecipe(id: string) {
    const without = (recipes: RecipeSummary[]) => recipes.filter((recipe) => recipe.id !== id)

    changeLists((pages) => {
        const isListed = pages.some((page) => page.recipes.some((recipe) => recipe.id === id))
        return isListed
            ? pages.map((page) => ({ ...page, total: page.total - 1, recipes: without(page.recipes) }))
            : pages
    })
    changeMine(without)

    const { favoriteRecipes, setFavoriteRecipes } = useRecipesStore.getState()
    if (favoriteRecipes.some((recipe) => recipe.id === id)) void setFavoriteRecipes(without(favoriteRecipes))
}

const changeLists = (change: (pages: RecipesResponse[]) => RecipesResponse[]) =>
    queryClient.setQueriesData<RecipePages>(
        { queryKey: LISTS },
        (data) => data && { ...data, pages: change(data.pages) }
    )

const changeMine = (change: (recipes: RecipeSummary[]) => RecipeSummary[]) =>
    queryClient.setQueriesData<RecipeSummary[]>({ queryKey: MINE }, (data) => data && change(data))

const toSummary = (recipe: Recipe): RecipeSummary => ({
    id: recipe.id,
    user: recipe.user,
    title: recipe.title,
    public: recipe.public,
    banner: recipe.banner,
    time: recipe.time,
    mealType: recipe.mealType,
    country: recipe.country,
    persons: recipe.persons,
    isSaved: recipe.isSaved,
})

const sortByTitle = (recipes: RecipeSummary[]) =>
    [...recipes].sort((a, b) => (a.title ?? "").localeCompare(b.title ?? "", undefined, { sensitivity: "base" }))
