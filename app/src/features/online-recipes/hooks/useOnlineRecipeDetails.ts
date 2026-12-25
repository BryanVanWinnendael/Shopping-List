import { useCallback, useEffect, useState } from "react"
import { onlineRecipesClient } from "@/features/online-recipes/api"
import { useLoadError } from "@/hooks/useLoadError"
import { OnlineRecipeDetails } from "@/types/generated/models/online_recipe_details"

/** The online recipe with this url; null until it is loaded, or when that failed. */
export function useOnlineRecipeDetails(url?: string) {
    const [recipe, setRecipe] = useState<OnlineRecipeDetails | null>(null)

    const { error, onError, clearError } = useLoadError("Couldn't load the recipe", !recipe)

    const loadRecipe = useCallback(async () => {
        if (!url) return

        clearError()
        const response = await onlineRecipesClient.getOnlineRecipeDetails(url, onError)
        if (response) setRecipe(response)
    }, [url, onError, clearError])

    useEffect(() => {
        void loadRecipe()
    }, [loadRecipe])

    return { recipe, error, loadRecipe }
}
