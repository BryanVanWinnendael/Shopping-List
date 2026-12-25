import { useCallback, useEffect, useState } from "react"
import { recipesClient } from "@/features/recipes/api"

/** The countries that recipes have, for the filter. */
export default function useRecipesCountries() {
    const [countries, setCountries] = useState<string[]>([])

    const fetchCountries = useCallback(async () => {
        const response = await recipesClient.getRecipesCountries()
        if (response) setCountries(response.filter((country) => country?.trim()))
    }, [])

    useEffect(() => {
        void fetchCountries()
    }, [fetchCountries])

    return { countries, fetchCountries }
}
