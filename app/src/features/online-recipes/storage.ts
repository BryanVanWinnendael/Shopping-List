import { readJson, saveJson } from "@/lib/deviceStorage"
import { OnlineRecipe } from "@/types/generated/models/online_recipe"

const VIEW_LATER_KEY = "app_onlineRecipeViewLater"

export const getViewLaterRecipes = () => readJson<OnlineRecipe[]>(VIEW_LATER_KEY, []).catch(() => [])
export const setViewLaterRecipes = (recipes: OnlineRecipe[]) => saveJson(VIEW_LATER_KEY, recipes)
