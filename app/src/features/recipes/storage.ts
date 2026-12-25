import { FilterStates } from "@/features/recipes/types"
import { readJson, saveJson } from "@/lib/deviceStorage"
import { RecipeSummary } from "@/types/generated/models/recipe_summary"

const FAVORITE_RECIPES_KEY = "app_favoriteRecipes"
const ACTIVE_RECIPE_FILTER_KEY = "app_recipeFilter"

export const getFavoriteRecipes = () => readJson<RecipeSummary[]>(FAVORITE_RECIPES_KEY, [])
export const setFavoriteRecipes = (recipes: RecipeSummary[]) => saveJson(FAVORITE_RECIPES_KEY, recipes)

export const getActiveRecipeFilter = () => readJson<FilterStates | null>(ACTIVE_RECIPE_FILTER_KEY, null)
export const setActiveRecipeFilter = (filter: FilterStates) => saveJson(ACTIVE_RECIPE_FILTER_KEY, filter)
