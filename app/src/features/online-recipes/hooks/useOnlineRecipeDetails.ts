import { useQuery } from "@tanstack/react-query"
import { onlineRecipesClient } from "@/features/online-recipes/api"
import { useQueryError } from "@/hooks/useQueryError"
import { orThrow } from "@/lib/query"

/** The online recipe with this url; null until it is loaded, or when that failed. */
export function useOnlineRecipeDetails(url?: string) {
    const query = useQuery({
        queryKey: ["online-recipes", "details", url],
        queryFn: ({ signal }) =>
            orThrow(signal, (onError) => onlineRecipesClient.getOnlineRecipeDetails(url!, onError)),
        enabled: !!url,
        // Websites are slow, and their recipes hardly ever change.
        staleTime: Infinity,
        gcTime: Infinity,
    })
    const error = useQueryError(query)

    return { recipe: query.data ?? null, error, loadRecipe: query.refetch }
}
