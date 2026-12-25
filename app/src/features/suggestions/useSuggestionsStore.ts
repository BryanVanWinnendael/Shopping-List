import { create } from "zustand"
import { suggestionsClient } from "@/features/suggestions/api"
import { toProductKey } from "@/features/suggestions/productKey"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import { User } from "@/types"
import { Suggestion } from "@/types/generated/models/suggestion"

type SuggestionsState = {
    /** What this user probably wants to add today, best first. */
    suggestions: Suggestion[]
    user: User | null
    loadSuggestions: () => Promise<void>
    /** Remembers that the user added this product. */
    learnProduct: (product: string) => void
}

/** The user to make suggestions for, or null: then nothing may be sent. */
const getSuggestionsUser = () => {
    const { user, suggestionsEnabled } = useSettingsStore.getState()
    return suggestionsEnabled && user && user !== "None" ? user : null
}

export const useSuggestionsStore = create<SuggestionsState>((set, get) => ({
    suggestions: [],
    user: null,

    loadSuggestions: async () => {
        const user = getSuggestionsUser()
        // Never show the suggestions of the previous user.
        if (user !== get().user) set({ user, suggestions: [] })
        if (!user) return

        const suggestions = await suggestionsClient.getSuggestions(user)
        // Switched user or turned off in the meantime.
        if (suggestions && user === getSuggestionsUser()) set({ suggestions })
    },

    learnProduct: (product) => {
        const user = getSuggestionsUser()
        const key = toProductKey(product)
        if (!user || !key) return

        // Added today, so it doesn't come back once it is bought.
        set({ suggestions: get().suggestions.filter((suggestion) => toProductKey(suggestion.product) !== key) })
        void suggestionsClient.recordProduct(user, product)
    },
}))
