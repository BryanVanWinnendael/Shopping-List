import { useCallback, useEffect, useState } from "react"
import { recipesClient } from "@/features/recipes/api"
import { useRecipesStore } from "@/features/recipes/useRecipesStore"
import { Recipe } from "@/types/generated/models/recipe"

/** The recipe with this id; null until it is loaded. */
export function useRecipeDetails(id: string) {
    const [recipe, setRecipe] = useState<Recipe | null>(null)

    const loadRecipe = useCallback(async () => {
        const response = await recipesClient.getRecipe(id)
        if (response) setRecipe(response)
    }, [id])

    // Again when this recipe was changed elsewhere (e.g. edited by the assistant).
    const changedAt = useRecipesStore(({ changedRecipe }) => (changedRecipe?.id === id ? changedRecipe.at : 0))

    useEffect(() => {
        void loadRecipe()
    }, [loadRecipe, changedAt])

    return { recipe, setRecipe }
}
