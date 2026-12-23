import uuid from "react-native-uuid"
import { recipesClient } from "@/lib/recipes"
import { onlineRecipesClient } from "@/lib/online-recipes"
import { useRecipesStore } from "@/stores/useRecipesStore"
import { useSettingsStore } from "@/stores/useSettingsStore"
import { CreateRecipeRequest } from "@/types/generated/contracts/recipes"
import { MealType } from "@/types/generated/models/meal_type"
import { OnlineRecipe } from "@/types/generated/models/online_recipe"
import { OnlineRecipeDetails } from "@/types/generated/models/online_recipe_details"
import { RecipeSummary } from "@/types/generated/models/recipe_summary"
import { scaleIngredientName } from "./amounts"
import { findRecipe, knownSummaries, RecipeQuery } from "./recipeLookup"
import { AiAction, ChatCard } from "./types"

/**
 * Card data rides along on the result under a symbol key: JSON.stringify
 * skips it, so image urls and such never cost the model any tokens.
 */
const CARD = Symbol("card")
type WithCard = { [CARD]?: ChatCard }
const cardOf = (result: unknown) => (result as WithCard | null)?.[CARD] ?? null

const MEAL_TYPES: MealType[] = ["Breakfast", "Lunch", "Dinner", "Dessert"]

/** Saves a recipe for the user and puts it in the recipe list (which scrolls to it). */
async function saveRecipe(request: Omit<CreateRecipeRequest, "id" | "user">) {
    const user = useSettingsStore.getState().user
    if (!user) return null
    const response = await recipesClient.createRecipe({ ...request, id: uuid.v4() as string, user })
    if (response) useRecipesStore.getState().addRecipe(response)
    return response
}

async function deleteSavedRecipe(id: string) {
    const response = await recipesClient.deleteRecipe(id)
    if (response) useRecipesStore.getState().deleteRecipe(id)
}

const recipeParams = {
    recipeId: { type: "string", description: "Id of a saved recipe, when known from the context." },
    recipeTitle: { type: "string", description: "Recipe name the user mentioned, when there's no id." },
}

/** Read-only: lets the assistant use any recipe, also when it isn't open on screen. */
export const getRecipe: AiAction<RecipeQuery> = {
    name: "get_recipe",
    label: "Looking up the recipe",
    changesData: false,
    description:
        "Get a saved recipe's title, id, serving size and ingredients. Use it when the user talks about a recipe that isn't open on screen, e.g. 'add the lasagna ingredients to my list' from any screen, or to show one of their recipes (the app shows it as a card). With no id or title it returns the recipe that's open.",
    parameters: { type: "object", properties: recipeParams },

    async run(args, context) {
        const found = await findRecipe(args, context)
        if (!("recipe" in found)) return found
        const { id, title, persons, ingredients, time, image, source } = found.recipe
        return {
            id,
            title,
            persons,
            time,
            ingredients,
            [CARD]: {
                kind: "recipe",
                recipe: { title, image, time, persons, ingredients, source, recipeId: id },
            },
        }
    },
    card: cardOf,
}

type ConvertArgs = RecipeQuery & { persons?: number; items?: string[]; fromPersons?: number }

export const convertRecipeServings: AiAction<ConvertArgs> = {
    name: "convert_recipe_servings",
    label: "Converting servings",
    changesData: false,
    description:
        "Convert a recipe, or products the user names, to a different serving size. Returns every item with its scaled amount. Works for the open recipe, or any recipe by id or title. For products that aren't from a recipe, pass items and fromPersons. Call this first when the user asks to convert servings, show the result, and when they then ask to add it, pass those exact item names to add_to_shopping_list.",
    parameters: {
        type: "object",
        properties: {
            persons: { type: "number", description: "Target number of persons." },
            ...recipeParams,
            items: {
                type: "array",
                description: 'Products to convert when they are not from a recipe, e.g. ["5 apples"].',
                items: { type: "string" },
            },
            fromPersons: {
                type: "number",
                description: "The serving size the items are for now. Required with items.",
            },
        },
        required: ["persons"],
    },

    async run(args, context) {
        const target = typeof args.persons === "number" && args.persons > 0 ? Math.round(args.persons) : null
        if (!target) return { error: "Missing a valid persons count." }

        const explicit = (Array.isArray(args.items) ? args.items : [])
            .map((item) => (typeof item === "string" ? item.trim() : ""))
            .filter(Boolean)

        let title = ""
        let recipeId: string | null = null
        let basePersons: number | null
        let names: string[]

        if (explicit.length) {
            basePersons = typeof args.fromPersons === "number" && args.fromPersons > 0 ? args.fromPersons : null
            names = explicit
        } else {
            const found = await findRecipe(args, context)
            if (!("recipe" in found)) return found
            title = found.recipe.title
            recipeId = found.recipe.id
            basePersons = found.recipe.persons
            names = found.recipe.ingredients
        }

        if (!basePersons || basePersons <= 0) {
            return {
                error: explicit.length
                    ? "The items have no serving size. Ask the user how many persons the amounts are for."
                    : "The recipe has no serving size stored. Ask the user what it serves now.",
            }
        }

        const factor = target / basePersons
        return {
            ...(title ? { recipe: { id: recipeId, title } } : {}),
            fromPersons: basePersons,
            toPersons: target,
            items: names.map((name) => scaleIngredientName(name, factor)),
        }
    },
}

// ---------------------------------------------------------------------------

type CreateArgs = {
    title?: string
    ingredients?: string[]
    instructions?: string[]
    persons?: number
    time?: number
    mealType?: string
    country?: string
    public?: boolean
}

export const createRecipe: AiAction<CreateArgs, { recipe?: RecipeSummary | null; error?: string }> = {
    name: "create_recipe",
    label: "Saving the recipe",
    changesData: true,
    description:
        "Save a new recipe to the user's recipes, e.g. one you just suggested ('save that recipe') or one they dictate. Ingredients include their amounts ('200 g pasta'). Only call it when the user asks to save or create one.",
    parameters: {
        type: "object",
        properties: {
            title: { type: "string" },
            ingredients: { type: "array", items: { type: "string" }, description: "With amounts, e.g. '2 onions'." },
            instructions: { type: "array", items: { type: "string" }, description: "One step per entry." },
            persons: { type: "number", description: "How many persons the amounts are for." },
            time: { type: "number", description: "Total time in minutes." },
            mealType: { type: "string", description: `One of: ${MEAL_TYPES.join(", ")}.` },
            country: { type: "string", description: "Country of origin in English, e.g. 'Italy'." },
            public: { type: "boolean", description: "Visible to the other users. Defaults to true." },
        },
        required: ["title", "ingredients"],
    },
    async run(args) {
        if (!args.title?.trim()) return { error: "A recipe needs a title." }
        const recipe = await saveRecipe({
            title: args.title.trim(),
            ingredients: (args.ingredients ?? [])
                .map((item) => item.trim())
                .filter(Boolean)
                .map((product) => ({ product, type: "string" })),
            instructions: (args.instructions ?? []).map((step) => step.trim()).filter(Boolean),
            persons: args.persons && args.persons > 0 ? Math.round(args.persons) : null,
            time: args.time && args.time > 0 ? Math.round(args.time) : null,
            mealType: MEAL_TYPES.includes(args.mealType as MealType) ? (args.mealType as MealType) : null,
            country: args.country?.trim() || null,
            public: args.public ?? true,
        })
        return recipe ? { recipe } : { error: "Saving the recipe failed." }
    },
    receipt: ({ recipe }) =>
        recipe
            ? { ok: true, text: `Saved ${recipe.title} to your recipes`, undo: () => deleteSavedRecipe(recipe.id) }
            : { ok: false, text: "Couldn't save the recipe" },
}

// ---------------------------------------------------------------------------

type FavoriteResult = { title?: string; favorite?: boolean; error?: string; before?: RecipeSummary[] }

export const favoriteRecipe: AiAction<RecipeQuery & { favorite?: boolean }, FavoriteResult> = {
    name: "favorite_recipe",
    label: "Updating favourites",
    changesData: true,
    description: "Add a saved recipe to the favourites (favorite: true) or take it off (favorite: false).",
    parameters: {
        type: "object",
        properties: { ...recipeParams, favorite: { type: "boolean", description: "Defaults to true." } },
    },
    async run(args, context) {
        const found = await findRecipe(args, context)
        if (!("recipe" in found)) return found
        const { id, title } = found.recipe
        if (!id) return { error: "Online recipes can't be favourites. Save it to the user's recipes first." }

        const summary = knownSummaries().find((item) => item.id === id) ?? (await recipesClient.getRecipe(id))
        if (!summary) return { error: "Could not load that recipe." }

        const { favoriteRecipes, setFavoriteRecipes } = useRecipesStore.getState()
        const favorite = args.favorite ?? true
        const others = favoriteRecipes.filter((item) => item.id !== id)
        await setFavoriteRecipes(favorite ? [...others, summary] : others)
        return { title, favorite, before: favoriteRecipes }
    },
    receipt: ({ title, favorite, before }) =>
        title && before
            ? {
                  ok: true,
                  text: favorite ? `${title} is a favourite` : `${title} is no longer a favourite`,
                  undo: () => useRecipesStore.getState().setFavoriteRecipes(before),
              }
            : null,
}

// ---------------------------------------------------------------------------

/** Online search results by url, so a later "save the second one" still has its picture. */
const seenOnline = new Map<string, OnlineRecipe>()

const EMPTY_FILTER = { kitchens: [], courses: [], dishes: [], specials: [] }

/** Pages fetched per search (in parallel), so a good match on page 3 isn't missed. */
const SEARCH_PAGES = 3
const SEARCH_RESULTS = 8

/** Lowercase, no accents, letters and digits only: "Tomaten-soep" -> "tomaten soep". */
const normalize = (value: string) =>
    value
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, " ")
        .trim()

/**
 * How well a title matches the search words. Spaces are ignored for the
 * phrase, so "tomaten soep" also finds "tomatensoep".
 */
function matchScore(title: string, query: string) {
    const words = normalize(query).split(" ").filter(Boolean)
    if (!words.length) return 0
    const text = normalize(title)
    const joined = text.replace(/ /g, "")
    if (joined.includes(words.join(""))) return 100
    const found = words.filter((word) => joined.includes(word)).length
    return found === words.length ? 50 : (found / words.length) * 40
}

/** Words that only make the site's search worse: "tomatensoep recept" finds less than "tomatensoep". */
const FILLER = new Set([
    "recept",
    "recepten",
    "recipe",
    "recipes",
    "idee",
    "ideeen",
    "idea",
    "ideas",
    "gerecht",
    "gerechten",
    "lekker",
    "lekkere",
    "een",
    "a",
    "some",
])

/**
 * A few pages of results, best title matches first; ties keep the site's order.
 * Dutch writes dishes as one word, and the site only matches whole words: "tomaten
 * soep" mostly finds other soups, "tomatensoep" finds tomato soups. So a short
 * multi-word search also runs joined, and its results count first.
 */
async function searchRanked(query: string) {
    const words = normalize(query)
        .split(" ")
        .filter((word) => word && !FILLER.has(word))
    const cleaned = words.join(" ") || query
    const joined = words.length >= 2 && words.length <= 3 ? words.join("") : null

    const requests = [
        ...(joined ? [onlineRecipesClient.searchOnlineRecipes(joined, EMPTY_FILTER, 1, true)] : []),
        ...Array.from({ length: SEARCH_PAGES }, (_, index) =>
            // Only the main search's first page reports a failure to the user.
            onlineRecipesClient.searchOnlineRecipes(cleaned, EMPTY_FILTER, index + 1, index > 0)
        ),
    ]
    const pages = await Promise.all(requests)
    if (pages.every((page) => !page)) return null

    const seen = new Set<string>()
    const results = pages
        .flatMap((page) => page?.recipes ?? [])
        .filter((recipe) => recipe.url && !seen.has(recipe.url) && seen.add(recipe.url))

    const recipes = results
        .map((recipe, order) => ({ recipe, order, score: matchScore(recipe.title, cleaned) }))
        .sort((a, b) => b.score - a.score || a.order - b.order)
        .slice(0, SEARCH_RESULTS)
        .map(({ recipe }) => recipe)

    // The joined form also finds the most on the online recipes page.
    return { recipes, siteQuery: joined ?? cleaned }
}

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
        const { title, ingredients, instructions, persons, time, image, source } = details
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
        const recipe = await saveRecipe({
            title: details.title,
            banner: details.image || seenOnline.get(url ?? "")?.image,
            source: details.source,
            public: true,
            instructions: details.instructions,
            ingredients: details.ingredients.map((product) => ({ product, type: "string" })),
            persons: details.persons,
            time: details.time,
            isSaved: true,
        })
        return recipe ? { recipe } : { error: "Saving the recipe failed." }
    },
    receipt: ({ recipe }) =>
        recipe
            ? { ok: true, text: `Saved ${recipe.title} to your recipes`, undo: () => deleteSavedRecipe(recipe.id) }
            : { ok: false, text: "Couldn't save the recipe" },
}
