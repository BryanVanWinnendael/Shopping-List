import { router } from "expo-router"
import { recipesClient } from "@/lib/recipes"
import { storageClient } from "@/lib/storage"
import { useRecipesStore } from "@/stores/useRecipesStore"
import { useSettingsStore } from "@/stores/useSettingsStore"
import { Ingredient } from "@/types/generated/models/ingredient"
import { MealType } from "@/types/generated/models/meal_type"
import { Recipe } from "@/types/generated/models/recipe"
import { RecipeSummary } from "@/types/generated/models/recipe_summary"
import { scaleIngredientName } from "./amounts"
import { findSavedRecipe, RecipeQuery } from "./recipeLookup"
import { ActionContext, AiAction } from "./types"

/**
 * Editing and deleting saved recipes, with the app's own rules:
 * - only the user who made a recipe may change or delete it (same as the edit button);
 * - a favourite can't be deleted until it's unfavourited (same as the delete button).
 */

const MEAL_TYPES: MealType[] = ["Breakfast", "Lunch", "Dinner", "Dessert"]

const norm = (text: string | null | undefined) => (text ?? "").trim().toLowerCase()

const summaryOf = (recipe: Recipe): RecipeSummary => ({
    id: recipe.id,
    user: recipe.user,
    title: recipe.title,
    public: recipe.public,
    banner: recipe.banner,
    time: recipe.time,
    mealType: recipe.mealType,
    country: recipe.country,
    persons: recipe.persons,
    isSaved: recipe.isSaved,
})

/** Loads the recipe and checks the current user owns it. */
async function ownRecipe(query: RecipeQuery, context: ActionContext) {
    const found = await findSavedRecipe(query, context)
    if (!("recipe" in found)) return found
    const user = useSettingsStore.getState().user
    if (!user || found.recipe.user !== user) {
        return {
            error: `Not allowed: "${found.recipe.title}" was made by ${found.recipe.user || "someone else"}, and only they can change or delete it.`,
        }
    }
    return found
}

/** Writes a full recipe back and refreshes the list and any open details screen. */
async function writeRecipe(recipe: Recipe) {
    const response = await recipesClient.updateRecipe(recipe.id, {
        user: recipe.user,
        title: recipe.title,
        public: recipe.public,
        banner: recipe.banner,
        ingredients: recipe.ingredients,
        source: recipe.source,
        instructions: recipe.instructions,
        time: recipe.time,
        mealType: recipe.mealType,
        country: recipe.country,
        persons: recipe.persons,
    })
    if (!response) throw new Error("The server didn't accept the change.")
    const store = useRecipesStore.getState()
    store.updateRecipe(summaryOf(response))
    store.markRecipeChanged(recipe.id)
    return response
}

// ---------------------------------------------------------------------------

type UpdateArgs = RecipeQuery & {
    title?: string
    addIngredients?: string[]
    removeIngredients?: string[]
    replaceIngredients?: string[]
    instructions?: string[]
    scaleToPersons?: number
    persons?: number
    time?: number
    mealType?: string
    country?: string
    public?: boolean
}

type UpdateResult = { error?: string; changed?: string[]; title?: string; before?: Recipe }

export const updateRecipe: AiAction<UpdateArgs, UpdateResult> = {
    name: "update_recipe",
    label: "Editing the recipe",
    changesData: true,
    description:
        "Edit one of the user's own saved recipes (only allowed for recipes they made; others get an error you should explain). Pass only what changes: title; addIngredients / removeIngredients (by name) or replaceIngredients (the full new list, with amounts); instructions (the full new list of steps); scaleToPersons to rewrite every amount for a new serving size; persons (without rescaling); time in minutes; mealType; country; public.",
    parameters: {
        type: "object",
        properties: {
            recipeId: { type: "string" },
            recipeTitle: { type: "string" },
            title: { type: "string", description: "New title." },
            addIngredients: { type: "array", items: { type: "string" }, description: "With amounts." },
            removeIngredients: { type: "array", items: { type: "string" } },
            replaceIngredients: { type: "array", items: { type: "string" } },
            instructions: { type: "array", items: { type: "string" }, description: "All steps, in order." },
            scaleToPersons: { type: "number", description: "Rescale every amount to this many persons." },
            persons: { type: "number", description: "Set the serving size without changing amounts." },
            time: { type: "number" },
            mealType: { type: "string", description: `One of: ${MEAL_TYPES.join(", ")}.` },
            country: { type: "string" },
            public: { type: "boolean" },
        },
    },

    async run(args, context) {
        const found = await ownRecipe(args, context)
        if (!("recipe" in found)) return found
        const before = found.recipe
        const next: Recipe = { ...before, ingredients: [...(before.ingredients ?? [])] }
        const changed: string[] = []
        const notFound: string[] = []

        if (args.title?.trim() && args.title.trim() !== before.title) {
            next.title = args.title.trim()
            changed.push("title")
        }

        if (args.replaceIngredients?.length) {
            next.ingredients = args.replaceIngredients
                .map((product) => product.trim())
                .filter(Boolean)
                .map((product): Ingredient => {
                    // Keep the photo of an ingredient that stays.
                    const same = before.ingredients?.find((item) => norm(item.product) === norm(product))
                    return same ?? { product, type: "string" }
                })
            changed.push("ingredients")
        }

        for (const name of args.removeIngredients ?? []) {
            const index = next.ingredients!.findIndex((item) => norm(item.product).includes(norm(name)))
            if (index === -1) notFound.push(name)
            else next.ingredients!.splice(index, 1)
        }
        if (args.removeIngredients?.length && notFound.length < args.removeIngredients.length) {
            changed.push("removed ingredients")
        }

        const added = (args.addIngredients ?? []).map((product) => product.trim()).filter(Boolean)
        if (added.length) {
            next.ingredients!.push(...added.map((product): Ingredient => ({ product, type: "string" })))
            changed.push("added ingredients")
        }

        if (args.instructions?.length) {
            next.instructions = args.instructions.map((step) => step.trim()).filter(Boolean)
            changed.push("steps")
        }

        if (typeof args.scaleToPersons === "number" && args.scaleToPersons > 0) {
            const target = Math.round(args.scaleToPersons)
            if (!before.persons)
                return { error: "The recipe has no serving size to scale from. Ask what it serves now." }
            const factor = target / before.persons
            next.ingredients = next.ingredients!.map((item) => ({
                ...item,
                product: item.product ? scaleIngredientName(item.product, factor) : item.product,
            }))
            next.persons = target
            changed.push(`amounts for ${target} persons`)
        } else if (typeof args.persons === "number" && args.persons > 0) {
            next.persons = Math.round(args.persons)
            changed.push("serving size")
        }

        if (typeof args.time === "number" && args.time > 0) {
            next.time = Math.round(args.time)
            changed.push("time")
        }
        if (args.mealType && MEAL_TYPES.includes(args.mealType as MealType)) {
            next.mealType = args.mealType as MealType
            changed.push("meal type")
        }
        if (args.country?.trim()) {
            next.country = args.country.trim()
            changed.push("country")
        }
        if (typeof args.public === "boolean" && args.public !== !!before.public) {
            next.public = args.public
            changed.push(args.public ? "made public" : "made private")
        }

        if (!changed.length) {
            return { error: notFound.length ? `Not in the recipe: ${notFound.join(", ")}.` : "Nothing to change." }
        }

        await writeRecipe(next)
        return { changed, title: next.title, before, ...(notFound.length ? { notInRecipe: notFound } : {}) }
    },

    receipt: ({ changed, title, before }) =>
        changed && before
            ? {
                  ok: true,
                  text: `Updated ${title}: ${changed.join(", ")}`,
                  undo: () => writeRecipe(before).then(() => {}),
              }
            : null,
}

// ---------------------------------------------------------------------------

type DeleteArgs = RecipeQuery & { confirmed?: boolean }
type DeleteResult = { error?: string; deleted?: Recipe; restorable?: boolean }

/**
 * Deleting also deletes the recipe's uploaded photos, which can't come back.
 * So Undo is only offered for recipes without uploaded photos.
 */
const hasUploadedPhotos = (recipe: Recipe) =>
    (!!recipe.banner && !recipe.isSaved) || (recipe.ingredients ?? []).some((item) => !!item.url)

export const deleteRecipe: AiAction<DeleteArgs, DeleteResult> = {
    name: "delete_recipe",
    label: "Deleting the recipe",
    changesData: true,
    description:
        "Delete one of the user's own saved recipes (only allowed for recipes they made). Always ask first and only call with confirmed: true after a clear yes. A favourite must be unfavourited first (favorite_recipe with favorite: false) — offer to do that.",
    parameters: {
        type: "object",
        properties: {
            recipeId: { type: "string" },
            recipeTitle: { type: "string" },
            confirmed: { type: "boolean", description: "True only after the user said yes to deleting it." },
        },
    },

    async run(args, context) {
        const found = await ownRecipe(args, context)
        if (!("recipe" in found)) return found
        const recipe = found.recipe

        if (useRecipesStore.getState().favoriteRecipes.some((item) => item.id === recipe.id)) {
            return { error: `"${recipe.title}" is a favourite. It has to be unfavourited before it can be deleted.` }
        }
        if (!args.confirmed) {
            return {
                error: `Ask the user to confirm deleting "${recipe.title}", then call again with confirmed: true.`,
            }
        }

        const storage = await storageClient.deleteRecipeStorage(recipe.id)
        if (!storage) return { error: "Deleting the recipe's photos failed, so the recipe was kept." }
        const response = await recipesClient.deleteRecipe(recipe.id)
        if (!response) return { error: "Deleting the recipe failed." }

        useRecipesStore.getState().deleteRecipe(recipe.id)
        // Don't leave the user on the details screen of a recipe that's gone.
        if (context.openRecipe?.id === recipe.id) router.replace("/recipes")

        return { deleted: recipe, restorable: !hasUploadedPhotos(recipe) }
    },

    receipt: ({ deleted, restorable }) =>
        deleted
            ? {
                  ok: true,
                  text: `Deleted ${deleted.title}`,
                  undo: restorable
                      ? async () => {
                            const { id, ...rest } = deleted
                            const response = await recipesClient.createRecipe({ id, ...rest })
                            if (!response) throw new Error("Restoring failed")
                            useRecipesStore.getState().addRecipe(response)
                        }
                      : undefined,
              }
            : null,
}
