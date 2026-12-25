import { addToShoppingList, removeFromShoppingList, updateListItem } from "@/features/assistant/actions/shoppingList"
import { addWeeklyProducts, removeWeeklyProducts } from "@/features/assistant/actions/weekly"
import { convertRecipeServings, createRecipe, favoriteRecipe, getRecipe } from "@/features/assistant/actions/recipes"
import { findOnlineRecipes, getOnlineRecipe, saveOnlineRecipe } from "@/features/assistant/actions/onlineRecipes"
import { deleteRecipe, updateRecipe } from "@/features/assistant/actions/manageRecipes"
import {
    changeAccentColor,
    changeTextSize,
    changeTheme,
    openScreen,
    searchProducts,
} from "@/features/assistant/actions/app"
import { createTheme, editTheme } from "@/features/assistant/actions/themes"
import { ActionContext, ActionReceipt, AiAction, ChatCard } from "@/features/assistant/actions/types"

export type {
    ActionContext,
    ActionReceipt,
    AiAction,
    ChatCard,
    RecipeCardData,
} from "@/features/assistant/actions/types"

/**
 * Everything the assistant can do, on every screen except the admin ones.
 * To add an action, write it next to these (see `types.ts`) and add it to
 * this list. The tool schemas, the prompt and the progress labels all come
 * from here.
 */
export const AI_ACTIONS: AiAction[] = [
    // Shopping list
    addToShoppingList,
    removeFromShoppingList,
    updateListItem,
    // Weekly list
    addWeeklyProducts,
    removeWeeklyProducts,
    // Recipes
    getRecipe,
    convertRecipeServings,
    createRecipe,
    favoriteRecipe,
    updateRecipe,
    deleteRecipe,
    findOnlineRecipes,
    getOnlineRecipe,
    saveOnlineRecipe,
    // Products
    searchProducts,
    // App
    openScreen,
    changeTheme,
    createTheme,
    editTheme,
    changeAccentColor,
    changeTextSize,
]

const byName = new Map(AI_ACTIONS.map((action) => [action.name, action]))

export const ACTION_NAMES = AI_ACTIONS.map((action) => action.name)

/** OpenAI-style tool definitions for the cloud models. */
export const AI_TOOLS = AI_ACTIONS.map((action) => ({
    type: "function" as const,
    function: { name: action.name, description: action.description, parameters: action.parameters },
}))

export const actionLabel = (name: string) => byName.get(name)?.label ?? "Working"

type ActionOutcome = {
    /** JSON for the model. */
    content: string
    /** For the user, only when data changed. */
    receipt: ActionReceipt | null
    /** Rich content for the chat, e.g. a recipe card. */
    card?: ChatCard | null
}

const fail = (error: string): ActionOutcome => ({ content: JSON.stringify({ error }), receipt: null })

export async function runAction(name: string, rawArgs: unknown, context: ActionContext): Promise<ActionOutcome> {
    // Hard stop, whatever the model asks: no actions on admin pages.
    if (context.adminPage) return fail("Actions are turned off on admin pages.")

    const action = byName.get(name)
    if (!action) return fail(`Unknown action: ${name}`)

    // Some providers send arguments already parsed instead of as a JSON string.
    let args: unknown = {}
    if (rawArgs && typeof rawArgs === "object") {
        args = rawArgs
    } else if (typeof rawArgs === "string" && rawArgs.trim()) {
        try {
            args = JSON.parse(rawArgs)
        } catch {
            return fail("Arguments were not valid JSON.")
        }
    }

    try {
        const result = await action.run(args, context)
        const receipt = action.changesData ? (action.receipt?.(result) ?? null) : null
        return { content: JSON.stringify(result), receipt, card: action.card?.(result) ?? null }
    } catch (error) {
        return {
            content: JSON.stringify({ error: error instanceof Error ? error.message : String(error) }),
            receipt: action.changesData ? { ok: false, text: `${action.label} failed` } : null,
        }
    }
}
