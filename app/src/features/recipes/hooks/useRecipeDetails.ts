import { useCallback, useEffect, useState } from "react"
import { recipesClient } from "@/features/recipes/api"
import { useRecipesStore } from "@/features/recipes/useRecipesStore"
import { useLoadError } from "@/hooks/useLoadError"
import { Recipe } from "@/types/generated/models/recipe"

/** The recipes that were opened before. They show at once, while the newest version loads. */
const opened = new Map<string, Recipe>()

/** What the lists already know about a recipe. */
const findSummary = (id: string) => {
    const { recipes, userRecipes, favoriteRecipes } = useRecipesStore.getState()
    return [recipes, userRecipes, favoriteRecipes].flat().find((recipe) => recipe.id === id) ?? null
}

/** The recipe with this id; null until it is loaded, or when that failed. */
export function useRecipeDetails(id: string) {
    const [recipe, setRecipe] = useState(() => opened.get(id) ?? null)
    const [summary] = useState(() => findSummary(id))

    const { error, onError, clearError } = useLoadError("Couldn't load the recipe", !recipe)

    const showRecipe = useCallback(
        (loaded: Recipe) => {
            opened.set(id, loaded)
            setRecipe(loaded)
        },
        [id]
    )

    const loadRecipe = useCallback(async () => {
        clearError()
        // The user can already read it, so it doesn't matter when only the update fails.
        const response = await recipesClient.getRecipe(id, opened.has(id) ? undefined : onError)
        if (response) showRecipe(response)
    }, [id, showRecipe, onError, clearError])

    // Again when this recipe was changed elsewhere (e.g. edited by the assistant).
    const changedAt = useRecipesStore(({ changedRecipe }) => (changedRecipe?.id === id ? changedRecipe.at : 0))

    useEffect(() => {
        void loadRecipe()
    }, [loadRecipe, changedAt])

    return { recipe, summary, setRecipe: showRecipe, error, loadRecipe }
}
