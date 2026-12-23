import { Recipe } from "@/types/generated/models/recipe"
import { OnlineRecipeDetails } from "@/types/generated/models/online_recipe_details"

/** JSON schema for an action's arguments (the OpenAI tool "parameters" shape). */
export type ActionParameters = {
    type: "object"
    properties: Record<string, unknown>
    required?: string[]
}

/** What an action can see when it runs, wherever the user is in the app. */
export type ActionContext = {
    /** The saved recipe that's open on screen, if any. */
    openRecipe: Recipe | null
    /** The online recipe that's open on screen, if any. */
    openOnlineRecipe: OnlineRecipeDetails | null
    /** On an admin page (logs, categories): every action is blocked there. */
    adminPage: boolean
}

/**
 * One thing the assistant can do. Every action works on every screen: it gets
 * what it needs from the stores or the API, never from the screen being open.
 *
 * To add an action: write one in this folder and list it in `index.ts`.
 */
export type AiAction<Args = any, Result = any> = {
    /** Tool name the model calls, snake_case. */
    name: string
    /** Shown in the chat while it runs, e.g. "Adding to your list". */
    label: string
    /** Tells the model when and how to use it. */
    description: string
    parameters: ActionParameters
    /** True when it changes app data. Changes get a receipt under the reply. */
    changesData: boolean
    run: (args: Args, context: ActionContext) => Promise<Result>
    /** Receipt text for the user (only for data changes). Null hides the receipt. */
    receipt?: (result: Result) => ActionReceipt | null
    /** Something to show in the chat, e.g. a recipe card. Null shows nothing. */
    card?: (result: Result) => ChatCard | null
}

/** A recipe as the chat shows it: online (url) or saved (recipeId). */
export type RecipeCardData = {
    title: string
    image?: string | null
    time?: number | null
    persons?: number | null
    ingredients: string[]
    /** Where the recipe comes from (a web page), shown as a link. */
    source?: string | null
    /** Online recipe page, for opening and saving it. */
    url?: string | null
    /** Saved recipe id, for opening it. */
    recipeId?: string | null
}

/** Rich content under an assistant reply. */
export type ChatCard =
    | { kind: "recipe"; recipe: RecipeCardData }
    | {
          kind: "recipes"
          recipes: Pick<RecipeCardData, "title" | "image" | "url" | "recipeId">[]
          /** Online search words, for the "Search more" tile that opens the online recipes page. */
          query?: string
      }

/** A short line under the assistant's reply saying what actually changed. */
export type ActionReceipt = {
    ok: boolean
    text: string
    /** Puts things back the way they were. Shown as an Undo button. */
    undo?: () => Promise<void>
}
