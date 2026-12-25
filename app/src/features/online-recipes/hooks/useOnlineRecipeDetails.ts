import { useEffect, useState } from "react"
import { onlineRecipesClient } from "@/features/online-recipes/api"
import { OnlineRecipeDetails } from "@/types/generated/models/online_recipe_details"

/** The online recipe with this url; null until it is loaded. */
export function useOnlineRecipeDetails(url?: string) {
    const [recipe, setRecipe] = useState<OnlineRecipeDetails | null>(null)

    useEffect(() => {
        if (!url) return

        void onlineRecipesClient.getOnlineRecipeDetails(url).then((response) => {
            if (response) setRecipe(response)
        })
    }, [])

    return recipe
}
