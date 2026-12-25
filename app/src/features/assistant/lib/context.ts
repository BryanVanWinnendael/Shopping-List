import { listenToProducts } from "@/features/shopping-list/productActions"
import { findCustomTheme } from "@/theme/customTheme"
import { useAiContextStore } from "@/features/assistant/useAiContextStore"
import { useProductsListStore } from "@/features/shopping-list/useProductsListStore"
import { useWeeklyStore } from "@/features/weekly/useWeeklyStore"
import { useRecipesStore } from "@/features/recipes/useRecipesStore"
import { selectAccent, useSettingsStore } from "@/features/settings/useSettingsStore"
import { ChatContext } from "@/features/assistant/types"
import { ActionContext } from "@/features/assistant/actions"
import { ensureWeeklyLoaded } from "@/features/assistant/actions/weekly"

// Cap list snapshots so requests stay far under per-minute token budgets
// and on-device models stay within their context window.
const MAX_ITEMS = 100

const RECIPE_DETAIL = /^\/recipes\/[^/]+$/

// Admin-only screens. The assistant takes no actions and reads no data there.
const ADMIN_PATHS = ["/logs", "/categories", "/weeklyCategories"]

export const isAdminPage = (pathname: string) => ADMIN_PATHS.includes(pathname)

const PAGE_TITLES: Record<string, string> = {
    "/": "Shopping List",
    "/recipes": "Recipes",
    "/online-recipes": "Online Recipes",
    "/online-recipes/details": "Online recipe details",
    "/searchProducts": "Search Products",
    "/weekly": "Weekly List",
    "/weeklyCategories": "Weekly Categories",
    "/settings": "Settings",
    "/logs": "Logs",
    "/categories": "Categories",
}

export function getPageTitle(pathname: string) {
    if (RECIPE_DETAIL.test(pathname)) return useAiContextStore.getState().recipe?.title || "Recipe details"
    return PAGE_TITLES[pathname] ?? "this screen"
}

/** The recipe open on screen. The stores keep the last one, so check the route too. */
export function getActionContext(pathname: string): ActionContext {
    const { recipe, onlineRecipe } = useAiContextStore.getState()
    return {
        openRecipe: RECIPE_DETAIL.test(pathname) ? recipe : null,
        openOnlineRecipe: pathname === "/online-recipes/details" ? onlineRecipe : null,
        adminPage: isAdminPage(pathname),
    }
}

let userRecipesRequested = false

/**
 * Make sure the app-wide data is there before the first question, also when
 * the user never opened those screens: the list listener and their recipes.
 */
export async function prepareAiContext() {
    listenToProducts()
    void ensureWeeklyLoaded().catch(() => {})

    if (userRecipesRequested || useRecipesStore.getState().userRecipes.length) return
    userRecipesRequested = true

    const load = useRecipesStore
        .getState()
        .loadUserRecipes()
        .catch(() => {
            userRecipesRequested = false
        })
    // Never hold the answer up for long on a slow network.
    await Promise.race([load, new Promise((resolve) => setTimeout(resolve, 2500))])
}

/** What's on the current screen, beyond the app-wide data. */
function getScreen(pathname: string): Record<string, unknown> {
    if (isAdminPage(pathname)) return { admin: true }

    const { recipe, onlineRecipes, onlineRecipe, searchSnapshot } = useAiContextStore.getState()

    if (pathname === "/recipes") {
        const { recipes } = useRecipesStore.getState()
        return { visibleRecipes: recipes.slice(0, MAX_ITEMS).map(({ id, title }) => ({ id, title })) }
    }

    if (RECIPE_DETAIL.test(pathname) && recipe) {
        return { openRecipe: recipe }
    }

    if (pathname === "/online-recipes") {
        return { onlineRecipes: (onlineRecipes ?? []).slice(0, MAX_ITEMS).map((item) => ({ title: item.title })) }
    }

    if (pathname === "/online-recipes/details" && onlineRecipe) {
        return { openOnlineRecipe: onlineRecipe }
    }

    if (pathname === "/searchProducts") {
        return {
            searchQuery: searchSnapshot?.query ?? "",
            searchResults: (searchSnapshot?.products ?? [])
                .slice(0, MAX_ITEMS)
                .map((item) => ({ name: item.name, brand: item.brand, category: item.category })),
        }
    }

    return {}
}

/**
 * Everything the assistant knows, read fresh on every message: the app-wide
 * data (always, on every screen) plus what's on the current screen.
 */
export function getAiContext(pathname: string): ChatContext {
    const { products } = useProductsListStore.getState()
    const { weeklyProducts } = useWeeklyStore.getState()
    const { userRecipes, favoriteRecipes } = useRecipesStore.getState()
    const settings = useSettingsStore.getState()
    const { user, theme, customThemes, fontSize } = settings

    return {
        type: "app",
        user,
        settings: {
            theme: findCustomTheme(customThemes, theme)?.name ?? theme,
            ownThemes: customThemes.map(({ name, background, surface, accent }) => ({
                name,
                background,
                ...(surface && { cards: surface }),
                accent,
            })),
            accentColor: selectAccent(settings),
            listTextSize: fontSize,
        },
        currentScreen: { name: getPageTitle(pathname), ...getScreen(pathname) },
        shoppingList: Object.values(products ?? {})
            .slice(0, MAX_ITEMS * 2)
            .map((item) => (item.recipe?.title ? `${item.name} (for ${item.recipe.title})` : item.name)),
        weeklyList: weeklyProducts.slice(0, MAX_ITEMS).map((item) => item.product),
        myRecipes: userRecipes.slice(0, MAX_ITEMS).map((item) => ({ id: item.id, title: item.title })),
        favorites: favoriteRecipes.slice(0, MAX_ITEMS).map((item) => ({ id: item.id, title: item.title })),
    }
}
