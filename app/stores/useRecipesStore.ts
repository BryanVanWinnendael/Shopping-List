import { create } from "zustand"
import {
    getActiveRecipeFilter,
    getFavoriteRecipes,
    recipesClient,
    setActiveRecipeFilter,
    setFavoriteRecipes as persistFavoriteRecipes,
} from "@/lib/recipes"
import { FilterStates } from "@/types/recipes"
import { getUser } from "@/lib/user"
import { RecipeSummary } from "@/types/generated/models/recipe_summary"

type RecipesState = {
    filter: boolean
    activeFilter: FilterStates

    recipes: RecipeSummary[]
    /** How many recipes match the filter and search, over all pages. Null when unknown. */
    total: number | null
    setTotal: (total: number | null) => void
    userRecipes: RecipeSummary[]
    favoriteRecipes: RecipeSummary[]

    loadRecipes: () => Promise<void>
    loadUserRecipes: () => Promise<void>

    setFilter: (filter: boolean) => void
    setActiveFilter: (filter: FilterStates) => Promise<void>
    updateFilter: (filter: Partial<FilterStates>) => void

    setRecipes: (recipes: RecipeSummary[] | ((prev: RecipeSummary[]) => RecipeSummary[])) => void
    setUserRecipes: (recipes: RecipeSummary[]) => void

    addRecipe: (recipe: RecipeSummary) => void
    // The recipe the user just created; the list scrolls to it once, then clears it.
    lastCreatedId: string | null
    clearLastCreated: () => void
    // Bumped when a recipe changes outside its own screen (e.g. by the assistant),
    // so an open details screen reloads it.
    changedRecipe: { id: string; at: number } | null
    markRecipeChanged: (id: string) => void
    updateRecipe: (recipe: RecipeSummary) => void
    deleteRecipe: (id: string) => void

    setFavoriteRecipes: (recipes: RecipeSummary[]) => Promise<void>
}

function sortByTitle(recipes: RecipeSummary[]) {
    return [...recipes].sort((a, b) =>
        (a.title ?? "").localeCompare(b.title ?? "", undefined, {
            sensitivity: "base",
        })
    )
}

export const useRecipesStore = create<RecipesState>((set, get) => ({
    filter: false,
    activeFilter: {
        public: true,
        mealType: "Any",
        country: "",
        time: null,
    },

    recipes: [],
    total: null,
    setTotal: (total) => set({ total }),
    userRecipes: [],
    favoriteRecipes: [],

    loadRecipes: async () => {
        const storedFilter = await getActiveRecipeFilter()
        if (storedFilter) {
            set({ activeFilter: storedFilter })
        }

        const storedFavorites = await getFavoriteRecipes()
        if (storedFavorites !== null) {
            set({ favoriteRecipes: storedFavorites })
        }
    },

    loadUserRecipes: async () => {
        const user = await getUser()
        const response = await recipesClient.getUserRecipes(user)
        if (response) {
            set({
                userRecipes: sortByTitle(response),
            })
        }
    },

    setFilter: (filter) => set({ filter }),

    setActiveFilter: async (filter) => {
        set({ activeFilter: filter })
        await setActiveRecipeFilter(filter)
    },

    updateFilter: (data) => {
        void get().setActiveFilter({ ...get().activeFilter, ...data })
    },

    setRecipes: (recipes: RecipeSummary[] | ((prev: RecipeSummary[]) => RecipeSummary[])) =>
        set((state) => ({
            recipes: typeof recipes === "function" ? recipes(state.recipes) : recipes,
        })),

    setUserRecipes: (recipes) =>
        set({
            userRecipes: sortByTitle(recipes),
        }),

    addRecipe: (recipe) =>
        set((state) => ({
            recipes: sortByTitle([...state.recipes, recipe]),
            userRecipes: recipe.user ? sortByTitle([...state.userRecipes, recipe]) : state.userRecipes,
            lastCreatedId: recipe.id ?? null,
        })),

    lastCreatedId: null,
    clearLastCreated: () => set({ lastCreatedId: null }),

    changedRecipe: null,
    markRecipeChanged: (id) => set({ changedRecipe: { id, at: Date.now() } }),

    updateRecipe: (updated) => {
        const isFavorite = get().favoriteRecipes.some((r) => r.id === updated.id)
        set((state) => ({
            recipes: sortByTitle(state.recipes.map((r) => (r.id === updated.id ? updated : r))),
            userRecipes: sortByTitle(state.userRecipes.map((r) => (r.id === updated.id ? updated : r))),
            favoriteRecipes: state.favoriteRecipes.map((r) => (r.id === updated.id ? updated : r)),
        }))
        // Keep the stored favorites in sync, or the old version comes back on restart.
        if (isFavorite) persistFavoriteRecipes(get().favoriteRecipes)
    },

    deleteRecipe: (id) => {
        const wasFavorite = get().favoriteRecipes.some((r) => r.id === id)
        set((state) => ({
            recipes: state.recipes.filter((r) => r.id !== id),
            userRecipes: state.userRecipes.filter((r) => r.id !== id),
            favoriteRecipes: state.favoriteRecipes.filter((r) => r.id !== id),
        }))
        if (wasFavorite) persistFavoriteRecipes(get().favoriteRecipes)
    },

    setFavoriteRecipes: async (recipes: RecipeSummary[]) => {
        set({ favoriteRecipes: recipes })
        await persistFavoriteRecipes(recipes)
    },
}))
