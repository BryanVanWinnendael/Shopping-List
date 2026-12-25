import { useMemo } from "react"
import { useRecipesStore } from "@/features/recipes/useRecipesStore"
import { FilterStates } from "@/features/recipes/types"

const NO_RECIPE_FILTER: FilterStates = {
    mealType: "Any",
    public: true,
    isSaved: false,
    country: "Any",
    time: null,
}

/** The active recipe filter. Changes apply right away and are remembered. */
export function useRecipesFilter() {
    const filter = useRecipesStore((state) => state.activeFilter)
    const update = useRecipesStore((state) => state.updateFilter)
    const setActiveFilter = useRecipesStore((state) => state.setActiveFilter)

    // One entry per active filter, so the label and the count cannot drift apart.
    const parts = useMemo(() => {
        const next: string[] = []

        if (filter.mealType !== "Any") next.push(filter.mealType)
        if (filter.time) next.push(`≤ ${filter.time} min`)
        if (filter.country && filter.country !== "Any") next.push(filter.country)
        if (!filter.public) next.push("Private")
        if (filter.isSaved) next.push("Online recipes")

        return next
    }, [filter])

    return {
        filter,
        count: parts.length,
        label: parts.length ? parts.join(", ") : "All",
        update,
        clear: () => setActiveFilter(NO_RECIPE_FILTER),
    }
}
