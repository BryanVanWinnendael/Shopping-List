import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { getKnownRecipes, recipeQuery } from "@/features/recipes/recipeQueries"
import { useQueryError } from "@/hooks/useQueryError"

/** The recipe with this id; null until it is loaded, or when that failed. An opened one shows at once next time. */
export function useRecipeDetails(id: string) {
    const query = useQuery(recipeQuery(id))
    // Quiet when only the update fails: the user can already read it.
    const error = useQueryError(query)

    // What the lists already know about it.
    const [summary] = useState(() => getKnownRecipes().find((recipe) => recipe.id === id) ?? null)

    return { recipe: query.data ?? null, summary, error, loadRecipe: query.refetch }
}
