import { create } from "zustand"
import * as storage from "@/features/recipes/storage"
import { FilterStates } from "@/features/recipes/types"
import { RecipeSummary } from "@/types/generated/models/recipe_summary"

/** What the phone itself knows about recipes. Those of the server are in `recipeQueries`. */
type RecipesState = {
    activeFilter: FilterStates
    favoriteRecipes: RecipeSummary[]
    /** Reads what is stored on the phone. */
    loadRecipes: () => Promise<void>

    setActiveFilter: (filter: FilterStates) => Promise<void>
    updateFilter: (filter: Partial<FilterStates>) => void

    /** The recipe the user just created; the list scrolls to it once, then clears it. */
    lastCreatedId: string | null
    clearLastCreated: () => void

    /** Deleted, but the user can still undo it. The lists leave them out. */
    hiddenIds: string[]
    hideRecipe: (id: string) => void
    unhideRecipe: (id: string) => void

    setFavoriteRecipes: (recipes: RecipeSummary[]) => Promise<void>
    toggleFavorite: (recipe: RecipeSummary) => Promise<void>
}

export const useRecipesStore = create<RecipesState>((set, get) => ({
    activeFilter: {
        public: true,
        mealType: "Any",
        country: "",
        time: null,
    },

    favoriteRecipes: [],

    loadRecipes: async () => {
        const storedFilter = await storage.getActiveRecipeFilter()
        if (storedFilter) {
            set({ activeFilter: storedFilter })
        }

        const storedFavorites = await storage.getFavoriteRecipes()
        if (storedFavorites !== null) {
            set({ favoriteRecipes: storedFavorites })
        }
    },

    setActiveFilter: async (filter) => {
        set({ activeFilter: filter })
        await storage.setActiveRecipeFilter(filter)
    },

    updateFilter: (data) => {
        void get().setActiveFilter({ ...get().activeFilter, ...data })
    },

    lastCreatedId: null,
    clearLastCreated: () => set({ lastCreatedId: null }),

    hiddenIds: [],
    hideRecipe: (id) => set(({ hiddenIds }) => ({ hiddenIds: [...hiddenIds, id] })),
    unhideRecipe: (id) => set(({ hiddenIds }) => ({ hiddenIds: hiddenIds.filter((hidden) => hidden !== id) })),

    setFavoriteRecipes: async (favoriteRecipes) => {
        set({ favoriteRecipes })
        await storage.setFavoriteRecipes(favoriteRecipes)
    },

    toggleFavorite: async (recipe) => {
        const { favoriteRecipes, setFavoriteRecipes } = get()
        const others = favoriteRecipes.filter((favorite) => favorite.id !== recipe.id)
        const isFavorite = others.length < favoriteRecipes.length

        await setFavoriteRecipes(isFavorite ? others : [...favoriteRecipes, recipe])
    },
}))
