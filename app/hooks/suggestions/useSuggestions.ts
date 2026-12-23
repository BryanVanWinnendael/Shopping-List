import { useCallback, useEffect, useMemo } from "react"
import { AppState } from "react-native"
import { useProductsList } from "@/hooks/products-list/useProductsList"
import { splitAmount, toProductKey } from "@/lib/suggestions"
import { useProductsListStore } from "@/stores/useProductsListStore"
import { useSettingsStore } from "@/stores/useSettingsStore"
import { useSuggestionsStore } from "@/stores/useSuggestionsStore"
import { Suggestion } from "@/types/generated/models/suggestion"

const MAX_SHOWN = 5

/** Loads the suggestions of the user, and again when the app comes back: it can be another day. */
export function useLoadSuggestions() {
    const user = useSettingsStore((state) => state.user)
    const enabled = useSettingsStore((state) => state.suggestionsEnabled)
    const loadSuggestions = useSuggestionsStore((state) => state.loadSuggestions)

    useEffect(() => {
        void loadSuggestions()

        const subscription = AppState.addEventListener("change", (state) => {
            if (state === "active") void loadSuggestions()
        })
        return () => subscription.remove()
    }, [user, enabled, loadSuggestions])
}

/**
 * The suggestions that are not on the list yet. While the user types, only the
 * ones that match.
 */
export function useSuggestions(query = "") {
    const suggestions = useSuggestionsStore((state) => state.suggestions)
    const products = useProductsListStore((state) => state.products)

    return useMemo(() => {
        if (!products || !suggestions.length) return []

        const onList = new Set(Object.values(products).map((product) => toProductKey(product.name)))
        const typed = toProductKey(query)

        return suggestions
            .filter(({ product }) => {
                const key = toProductKey(product)
                if (onList.has(key)) return false
                // The start of any word: "mi" finds "Milk" and "Oat milk".
                return !typed || ` ${key}`.includes(` ${typed}`)
            })
            .slice(0, MAX_SHOWN)
    }, [suggestions, products, query])
}

/** Adds a suggestion, with the amount the user already typed: "2 mi" and Milk is "2 Milk". */
export function useAddSuggestion(query = "") {
    const { actions } = useProductsList()
    const learnProduct = useSuggestionsStore((state) => state.learnProduct)

    return useCallback(
        ({ product }: Suggestion) => {
            learnProduct(product)
            void actions.createProduct(splitAmount(query).amount + product)
        },
        [actions, learnProduct, query]
    )
}
