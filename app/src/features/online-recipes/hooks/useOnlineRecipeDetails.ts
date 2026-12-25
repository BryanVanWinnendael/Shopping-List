import { useCallback, useEffect, useState } from "react"
import { onlineRecipesClient } from "@/features/online-recipes/api"
import { useLoadError } from "@/hooks/useLoadError"
import { OnlineRecipeDetails } from "@/types/generated/models/online_recipe_details"

/** The recipes that were opened before. Websites are slow, and their recipes hardly ever change. */
const opened = new Map<string, OnlineRecipeDetails>()

/** The online recipe with this url; null until it is loaded, or when that failed. */
export function useOnlineRecipeDetails(url?: string) {
    const [recipe, setRecipe] = useState(() => (url && opened.get(url)) || null)

    const { error, onError, clearError } = useLoadError("Couldn't load the recipe", !recipe)

    const loadRecipe = useCallback(async () => {
        if (!url) return

        clearError()
        const response = await onlineRecipesClient.getOnlineRecipeDetails(url, onError)
        if (!response) return
        opened.set(url, response)
        setRecipe(response)
    }, [url, onError, clearError])

    useEffect(() => {
        if (!url || !opened.has(url)) void loadRecipe()
    }, [url, loadRecipe])

    return { recipe, error, loadRecipe }
}
