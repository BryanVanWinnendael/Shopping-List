import { useQuery } from "@tanstack/react-query"
import { recipesClient } from "@/features/recipes/api"
import { orThrow } from "@/lib/query"

/** The countries that recipes have, for the filter. */
export default function useRecipesCountries() {
    const { data, refetch } = useQuery({
        queryKey: ["recipes", "countries"],
        queryFn: async ({ signal }) => {
            const countries = await orThrow(signal, recipesClient.getRecipesCountries)
            return countries.filter((country) => country?.trim())
        },
    })

    return { countries: data ?? [], fetchCountries: refetch }
}
