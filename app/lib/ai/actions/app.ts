import { router } from "expo-router"
import { switchTheme } from "@/components/themes/themeTransition"
import { closeAssistantSheet } from "@/lib/ai/assistantUi"
import { DEFAULT_FONT_SIZE, MAX_FONT_SIZE, MIN_FONT_SIZE } from "@/lib/constants"
import { findCustomTheme } from "@/lib/customTheme"
import { productsSearchClient } from "@/lib/product-search"
import { DEFAULT_ACOLOR } from "@/lib/theme"
import { selectAccent, useSettingsStore } from "@/stores/useSettingsStore"
import { ThemeId } from "@/types"
import { findRecipe } from "./recipeLookup"
import { AiAction } from "./types"

// Admin screens (logs, categories) are left out on purpose: the assistant never goes there.
const SCREENS = {
    "shopping-list": { path: "/", name: "Shopping list" },
    weekly: { path: "/weekly", name: "Weekly list" },
    "search-products": { path: "/searchProducts", name: "Search products" },
    recipes: { path: "/recipes", name: "My recipes" },
    "online-recipes": { path: "/online-recipes", name: "Online recipes" },
    settings: { path: "/settings", name: "Settings" },
} as const

type ScreenKey = keyof typeof SCREENS | "recipe" | "online-recipe"

type OpenArgs = { screen?: ScreenKey; recipeId?: string; recipeTitle?: string; url?: string; query?: string }

export const openScreen: AiAction<OpenArgs, { opened?: string; error?: string }> = {
    name: "open_screen",
    label: "Opening",
    changesData: true,
    description:
        "Open a screen for the user; this closes the chat. Use it when they ask to go somewhere or see something ('show me the lasagna', 'open my weekly list'). screen 'recipe' opens a saved recipe (recipeId or recipeTitle); 'online-recipe' opens an online recipe by url. Call it last, after any other actions.",
    parameters: {
        type: "object",
        properties: {
            screen: { type: "string", enum: [...Object.keys(SCREENS), "recipe", "online-recipe"] },
            recipeId: { type: "string" },
            recipeTitle: { type: "string" },
            url: { type: "string", description: "Online recipe url, for screen 'online-recipe'." },
            query: { type: "string", description: "Search words to fill in, for screen 'online-recipes'." },
        },
        required: ["screen"],
    },
    async run(args, context) {
        const { screen } = args

        if (screen === "recipe") {
            const found = await findRecipe(args, context)
            if (!("recipe" in found)) return found
            const { id, title } = found.recipe
            if (!id) return { error: "That's an online recipe; open it with screen 'online-recipe' and its url." }
            closeAssistantSheet()
            router.navigate({ pathname: "/recipes/[id]", params: { id, title } })
            return { opened: title }
        }

        if (screen === "online-recipe") {
            if (!args.url) return { error: "Opening an online recipe needs its url from find_online_recipes." }
            closeAssistantSheet()
            router.navigate({ pathname: "/online-recipes/details", params: { url: args.url } })
            return { opened: "the recipe" }
        }

        const target = screen ? SCREENS[screen] : undefined
        if (!target) return { error: `Unknown screen. Use one of: ${Object.keys(SCREENS).join(", ")}.` }
        closeAssistantSheet()

        if (screen === "online-recipes" && args.query?.trim()) {
            // t makes the same search run again if the page is already open with it.
            router.navigate({ pathname: "/online-recipes", params: { q: args.query.trim(), t: String(Date.now()) } })
            return { opened: `${target.name} for "${args.query.trim()}"` }
        }

        router.navigate(target.path)
        return { opened: target.name }
    },
    receipt: ({ opened }) => (opened ? { ok: true, text: `Opened ${opened}` } : null),
}

// ---------------------------------------------------------------------------

const THEMES: ThemeId[] = ["light", "dark", "true dark"]

const getThemeName = (id: ThemeId) =>
    findCustomTheme(useSettingsStore.getState().customThemes, id)?.name ?? `${id} mode`

export const changeTheme: AiAction<{ theme?: string }, { theme?: ThemeId; before?: ThemeId; error?: string }> = {
    name: "change_theme",
    label: "Changing the theme",
    changesData: true,
    description:
        "Switch the app's look: 'light', 'dark', or 'true dark' (pure black, saves battery on OLED), or the name of one of the user's own themes (settings.ownThemes). You can't make new ones; the user does that in Settings, under Theme.",
    parameters: {
        type: "object",
        properties: { theme: { type: "string" } },
        required: ["theme"],
    },
    async run({ theme }) {
        const { theme: before, customThemes } = useSettingsStore.getState()
        const wanted = theme?.trim().toLowerCase()
        const next =
            THEMES.find((id) => id === wanted) ?? customThemes.find(({ name }) => name.toLowerCase() === wanted)?.id
        if (!next) {
            const names = [...THEMES, ...customThemes.map(({ name }) => name)]
            return { error: `Theme must be one of: ${names.join(", ")}.` }
        }
        await switchTheme(next)
        return { theme: next, before }
    },
    receipt: ({ theme, before }) =>
        theme && before
            ? { ok: true, text: `Switched to ${getThemeName(theme)}`, undo: () => switchTheme(before) }
            : null,
}

// ---------------------------------------------------------------------------

const HEX = /^#[0-9a-f]{6}$/i

export const changeAccentColor: AiAction<{ color?: string }, { color?: string; before?: string; error?: string }> = {
    name: "change_accent_color",
    label: "Changing the accent color",
    changesData: true,
    description: `Change the accent color (buttons and highlights). Pass a hex color like '#7C5CFF'; pick a pleasant, readable shade when the user names a color ('purple', 'ocean blue'). 'default' resets it to the garden green.`,
    parameters: {
        type: "object",
        properties: { color: { type: "string", description: "Hex color '#RRGGBB', or 'default'." } },
        required: ["color"],
    },
    async run({ color }) {
        const next = color?.trim().toLowerCase() === "default" ? DEFAULT_ACOLOR : color?.trim()
        if (!next || !HEX.test(next)) return { error: "Pass a hex color like '#7C5CFF'." }
        const state = useSettingsStore.getState()
        const before = selectAccent(state)
        state.setAColor(next.toUpperCase())
        return { color: next.toUpperCase(), before }
    },
    receipt: ({ color, before }) =>
        color && before
            ? {
                  ok: true,
                  text: color === DEFAULT_ACOLOR ? "Accent color reset" : `Accent color is now ${color}`,
                  undo: async () => useSettingsStore.getState().setAColor(before),
              }
            : null,
}

// ---------------------------------------------------------------------------

const STEP = 10

export const changeTextSize: AiAction<{ change?: string; size?: number }, { size?: number; before?: number }> = {
    name: "change_text_size",
    label: "Changing the text size",
    changesData: true,
    description: `Change the text size of the products on the shopping list: 'bigger', 'smaller' or 'default', or an exact size from ${MIN_FONT_SIZE} to ${MAX_FONT_SIZE} (default ${DEFAULT_FONT_SIZE}).`,
    parameters: {
        type: "object",
        properties: {
            change: { type: "string", enum: ["bigger", "smaller", "default"] },
            size: { type: "number" },
        },
    },
    async run({ change, size }) {
        const { fontSize: before, setFontSize } = useSettingsStore.getState()
        let next =
            typeof size === "number"
                ? size
                : change === "bigger"
                  ? before + STEP
                  : change === "smaller"
                    ? before - STEP
                    : DEFAULT_FONT_SIZE
        next = Math.round(Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, next)))
        setFontSize(next)
        return { size: next, before }
    },
    receipt: ({ size, before }) =>
        size !== undefined && before !== undefined && size !== before
            ? {
                  ok: true,
                  text: size > before ? "Made the list text bigger" : "Made the list text smaller",
                  undo: async () => useSettingsStore.getState().setFontSize(before),
              }
            : null,
}

// ---------------------------------------------------------------------------

export const searchProducts: AiAction<{ query?: string }> = {
    name: "search_products",
    label: "Searching products",
    changesData: false,
    description:
        "Search the supermarket product catalogue ('oat milk', 'gluten free pasta'). Returns names, brands and categories. Use it to suggest real products, or when the user wants a specific brand on the list.",
    parameters: {
        type: "object",
        properties: { query: { type: "string" } },
        required: ["query"],
    },
    async run({ query }) {
        if (!query?.trim()) return { error: "Missing search words." }
        const response = await productsSearchClient.searchProducts(query.trim(), 1)
        const products = (response?.products ?? []).slice(0, 10)
        return products.length
            ? { products: products.map(({ name, brand, category }) => ({ name, brand, category })) }
            : { error: `No products found for "${query}".` }
    },
}
