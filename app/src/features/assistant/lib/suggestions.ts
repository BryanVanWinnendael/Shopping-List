import { findCustomTheme, isLightGround } from "@/theme/customTheme"
import { useAiContextStore } from "@/features/assistant/useAiContextStore"
import { useProductsListStore } from "@/features/shopping-list/useProductsListStore"
import { getUserRecipes } from "@/features/recipes/recipeQueries"
import { useRecipesStore } from "@/features/recipes/useRecipesStore"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import { isAdminPage } from "@/features/assistant/lib/context"

const RECIPE_DETAIL = /^\/recipes\/[^/]+$/

/**
 * Starter prompts for the welcome state, made for the screen the user is on
 * and filled with their own data where it helps ("Add the Lasagna
 * ingredients"). Max four, so they fit on two rows.
 */
export function getSuggestions(pathname: string): string[] {
    if (isAdminPage(pathname)) return ["What can you do?"]

    const { products } = useProductsListStore.getState()
    const { searchSnapshot } = useAiContextStore.getState()
    const { favoriteRecipes } = useRecipesStore.getState()
    const { theme, customThemes } = useSettingsStore.getState()
    const custom = findCustomTheme(customThemes, theme)
    const isLight = custom ? isLightGround(custom.background) : theme === "light"
    const listCount = Object.keys(products ?? {}).length
    const someRecipe = (favoriteRecipes[0] ?? getUserRecipes()[0])?.title

    if (pathname === "/") {
        return listCount
            ? [
                  "What's on my list?",
                  "What can I cook with this?",
                  "Add milk and eggs",
                  "I'm done shopping, clear the list",
              ]
            : ["Put my weekly items on the list", "Plan 3 dinners for this week", "Add milk and eggs"]
    }

    if (pathname === "/weekly") {
        return ["What's on my weekly list?", "Add milk every week", "Put my weekly items on the list"]
    }

    if (pathname === "/searchProducts") {
        const first = searchSnapshot?.products?.[0]?.name
        return [
            first ? `Add ${first} to my list` : "Find oat milk",
            "Which of these are vegan?",
            "Find gluten free pasta",
        ]
    }

    if (pathname === "/recipes") {
        return [
            someRecipe ? `Add the ${someRecipe} ingredients` : "Write a quick pasta recipe and save it",
            "Plan 3 dinners for this week",
            "Which recipe is the quickest?",
            "Write a quick pasta recipe and save it",
        ].filter((item, index, all) => all.indexOf(item) === index)
    }

    if (RECIPE_DETAIL.test(pathname)) {
        return [
            "Add everything to my list",
            "Make it for 2 persons",
            "What's missing from my list?",
            "Add to favorites",
        ]
    }

    if (pathname === "/online-recipes") {
        return ["Find a quick weeknight curry", "Something vegetarian", "A dessert with apples"]
    }

    if (pathname === "/online-recipes/details") {
        return ["Add the ingredients to my list", "Save to my recipes", "Make it for 2 persons"]
    }

    if (pathname === "/settings") {
        return [
            isLight ? "Switch to dark mode" : "Switch to light mode",
            "Make a theme in the style of the sea",
            "Create a random theme",
            "Make the list text bigger",
        ]
    }

    return ["What can you do?", "What's on my list?", "Ideas for dinner tonight"]
}
