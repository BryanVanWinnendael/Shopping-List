import { onlineRecipesClient } from "@/features/online-recipes/api"
import { toNewRecipe } from "@/features/online-recipes/saveOnlineRecipe"
import { OnlineRecipe } from "@/types/generated/models/online_recipe"
import { OnlineRecipeDetails } from "@/types/generated/models/online_recipe_details"
import { RecipeSummary } from "@/types/generated/models/recipe_summary"
import { AiAction } from "@/features/assistant/actions/types"
import { searchRanked } from "@/features/assistant/actions/onlineRecipeSearch"
import { CARD, cardOf } from "@/features/assistant/actions/cardData"
import { saveRecipe, deleteSavedRecipe } from "@/features/assistant/actions/saveRecipe"

/** Online search results by url, so a later "save the second one" still has its picture. */
const seenOnline = new Map<string, OnlineRecipe>()

export const findOnlineRecipes: AiAction<{ query?: string }> = {
    name: "find_online_recipes",
    label: "Searching recipes online",
    changesData: false,
    description:
        "Search recipes online ('something with chicken and rice', 'quick vegetarian pasta'). Returns titles and urls. The app shows the results as picture cards the user can tap, so don't list the titles again; just add a short line. The user can then ask to see, add, save or open one.",
    parameters: {
        type: "object",
        properties: {
            query: {
                type: "string",
                description:
                    "Just the dish or ingredients, in the user's words and language ('tomatensoep', 'kip curry'). No extra words like 'recipe' or 'ideas'.",
            },
        },
        required: ["query"],
    },
    async run({ query }) {
        if (!query?.trim()) return { error: "Missing search words." }
        const found = await searchRanked(query.trim())
        const recipes = found?.recipes ?? []
        recipes.forEach((recipe) => seenOnline.set(recipe.url, recipe))
        if (!recipes.length) return { error: `Nothing found online for "${query}".` }
        return {
            recipes: recipes.map(({ title, url }) => ({ title, url })),
            [CARD]: {
                kind: "recipes",
                recipes: recipes.map(({ title, url, image }) => ({ title, url, image })),
                query: found?.siteQuery,
            },
        }
    },
    card: cardOf,
}

/** The online recipe that's open, or one from a search, in full. */
async function onlineDetails(url: string | undefined, open: OnlineRecipeDetails | null) {
    if (!url) return open
    return (await onlineRecipesClient.getOnlineRecipeDetails(url)) ?? null
}

export const getOnlineRecipe: AiAction<{ url?: string }> = {
    name: "get_online_recipe",
    label: "Reading the recipe",
    changesData: false,
    description:
        "Get an online recipe's ingredients, steps, serving size and time, by url from find_online_recipes. Without a url it returns the online recipe that's open. The app shows it as a card with its photo, ingredients, source link and buttons to add it to the list, save it or open it.",
    parameters: { type: "object", properties: { url: { type: "string" } } },
    async run({ url }, context) {
        const details = await onlineDetails(url, context.openOnlineRecipe)
        if (!details) return { error: "No online recipe is open and no url was given." }
        const { title, instructions, persons, time, image, source } = details
        const ingredients = details.ingredients ?? []
        return {
            title,
            ingredients,
            instructions,
            persons,
            time,
            [CARD]: {
                kind: "recipe",
                recipe: {
                    title,
                    image: image || seenOnline.get(url ?? "")?.image,
                    time,
                    persons,
                    ingredients,
                    source,
                    url: url ?? null,
                },
            },
        }
    },
    card: cardOf,
}

export const saveOnlineRecipe: AiAction<{ url?: string }, { recipe?: RecipeSummary | null; error?: string }> = {
    name: "save_online_recipe",
    label: "Saving the recipe",
    changesData: true,
    description:
        "Save an online recipe to the user's recipes: the one that's open, or one from find_online_recipes by its url.",
    parameters: { type: "object", properties: { url: { type: "string" } } },
    async run({ url }, context) {
        const details = await onlineDetails(url, context.openOnlineRecipe)
        if (!details) return { error: "No online recipe is open and no url was given." }
        const image = details.image || seenOnline.get(url ?? "")?.image || ""
        const recipe = await saveRecipe(toNewRecipe({ ...details, image }))
        return recipe ? { recipe } : { error: "Saving the recipe failed." }
    },
    receipt: ({ recipe }) =>
        recipe
            ? { ok: true, text: `Saved ${recipe.title} to your recipes`, undo: () => deleteSavedRecipe(recipe.id) }
            : { ok: false, text: "Couldn't save the recipe" },
}
