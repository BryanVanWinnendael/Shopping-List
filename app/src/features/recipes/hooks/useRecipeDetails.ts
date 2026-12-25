import { useCallback, useEffect, useState } from "react"
import { recipesClient } from "@/features/recipes/api"
import { useRecipesStore } from "@/features/recipes/useRecipesStore"
import { useLoadError } from "@/hooks/useLoadError"
import { Recipe } from "@/types/generated/models/recipe"

/** The recipe with this id; null until it is loaded, or when that failed. */
export function useRecipeDetails(id: string) {
    const [recipe, setRecipe] = useState<Recipe | null>(null)

    const { error, onError, clearError } = useLoadError("Couldn't load the recipe", !recipe)

    const loadRecipe = useCallback(async () => {
        clearError()
        const response = await recipesClient.getRecipe(id, onError)
        if (response) setRecipe(response)
    }, [id, onError, clearError])

    // Again when this recipe was changed elsewhere (e.g. edited by the assistant).
    const changedAt = useRecipesStore(({ changedRecipe }) => (changedRecipe?.id === id ? changedRecipe.at : 0))

    useEffect(() => {
        void loadRecipe()
    }, [loadRecipe, changedAt])

    return { recipe, setRecipe, error, loadRecipe }
}
