import { recipesClient } from "@/features/recipes/api"
import { useRecipesStore } from "@/features/recipes/useRecipesStore"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import { Recipe } from "@/types/generated/models/recipe"
import { RecipeSummary } from "@/types/generated/models/recipe_summary"
import { ActionContext } from "@/features/assistant/actions/types"

/** A recipe in the one shape every action works with. */
type ResolvedRecipe = {
    /** Saved recipes have an id; online recipes don't. */
    id: string | null
    title: string
    persons: number | null
    ingredients: string[]
    image: string | null
    source: string | null
    time: number | null
}

export type RecipeQuery = { recipeId?: string; recipeTitle?: string }

type Lookup = { recipe: ResolvedRecipe } | { error: string; candidates?: { id: string; title: string }[] }

const norm = (text: string | null | undefined) => (text ?? "").trim().toLowerCase()

const fromSaved = (recipe: Recipe): ResolvedRecipe => ({
    id: recipe.id,
    title: recipe.title,
    persons: recipe.persons ?? null,
    ingredients: (recipe.ingredients ?? []).map((item) => item?.product?.trim() ?? "").filter(Boolean),
    image: recipe.banner || null,
    source: recipe.source || null,
    time: recipe.time ?? null,
})

async function loadSaved(id: string, context: ActionContext): Promise<Lookup> {
    if (context.openRecipe?.id === id) return { recipe: fromSaved(context.openRecipe) }
    const recipe = await recipesClient.getRecipe(id)
    return recipe ? { recipe: fromSaved(recipe) } : { error: `Could not load the recipe with id ${id}.` }
}

/** Every recipe summary the app already has in memory, without duplicates. */
export function knownSummaries(): RecipeSummary[] {
    const { recipes, userRecipes, favoriteRecipes } = useRecipesStore.getState()
    const seen = new Set<string>()
    return [...userRecipes, ...favoriteRecipes, ...recipes].filter((recipe) => {
        if (!recipe.id || seen.has(recipe.id)) return false
        seen.add(recipe.id)
        return true
    })
}

/** Like findRecipe, but only saved recipes, loaded in full (owner, images, everything). */
export async function findSavedRecipe(
    query: RecipeQuery,
    context: ActionContext
): Promise<{ recipe: Recipe } | { error: string; candidates?: { id: string; title: string }[] }> {
    const found = await findRecipe(query, context)
    if (!("recipe" in found)) return found
    const { id } = found.recipe
    if (!id) return { error: "That's an online recipe, not one of the saved recipes." }
    if (context.openRecipe?.id === id) return { recipe: context.openRecipe }
    const recipe = await recipesClient.getRecipe(id)
    return recipe ? { recipe } : { error: "Could not load that recipe." }
}

/**
 * Finds a recipe from anywhere in the app: the one open on screen, one the
 * app already loaded, or a search on the server. With nothing named, it uses
 * whatever recipe is open.
 */
export async function findRecipe({ recipeId, recipeTitle }: RecipeQuery, context: ActionContext): Promise<Lookup> {
    if (recipeId) return loadSaved(recipeId, context)

    const title = norm(recipeTitle)

    if (!title) {
        if (context.openRecipe) return { recipe: fromSaved(context.openRecipe) }
        if (context.openOnlineRecipe) {
            const online = context.openOnlineRecipe
            return {
                recipe: {
                    id: null,
                    title: online.title,
                    persons: online.persons ?? null,
                    ingredients: (online.ingredients ?? []).map((item) => item.trim()).filter(Boolean),
                    image: online.image || null,
                    source: online.source || null,
                    time: online.time || null,
                },
            }
        }
        return { error: "No recipe is open and none was named. Ask the user which recipe they mean." }
    }

    // The open recipe, by name.
    if (context.openRecipe && norm(context.openRecipe.title) === title) {
        return { recipe: fromSaved(context.openRecipe) }
    }
    if (context.openOnlineRecipe && norm(context.openOnlineRecipe.title) === title) {
        return findRecipe({}, { ...context, openRecipe: null })
    }

    // Recipes the app already has, then the server.
    let matches = knownSummaries().filter((recipe) => norm(recipe.title).includes(title))

    if (!matches.length) {
        const user = useSettingsStore.getState().user
        if (user) {
            const response = await recipesClient.searchRecipes(user, 1, recipeTitle!.trim(), {
                public: true,
                mealType: "Any",
            })
            matches = response?.recipes ?? []
        }
    }

    if (!matches.length) return { error: `No recipe called "${recipeTitle}" was found.` }

    const exact = matches.find((recipe) => norm(recipe.title) === title)
    if (exact?.id) return loadSaved(exact.id, context)
    if (matches.length === 1 && matches[0].id) return loadSaved(matches[0].id, context)

    return {
        error: "Several recipes match. Ask the user which one they mean.",
        candidates: matches.slice(0, 8).map((recipe) => ({ id: recipe.id!, title: recipe.title ?? "" })),
    }
}
