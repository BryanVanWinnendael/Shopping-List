import { useEffect } from "react"
import { create } from "zustand"
import { getAIProvider, setAIProvider } from "@/features/assistant/lib/settings"
import { AIProvider } from "@/features/assistant/types"
import { OnlineRecipe } from "@/types/generated/models/online_recipe"
import { OnlineRecipeDetails } from "@/types/generated/models/online_recipe_details"
import { Product as SearchProduct } from "@/types/generated/models/product"
import { Recipe } from "@/types/generated/models/recipe"

/** What the open screens show, as far as the other stores don't know it. */
type SharedByScreens = {
    recipe: Recipe | null
    onlineRecipe: OnlineRecipeDetails | null
    onlineRecipes: OnlineRecipe[] | null
    searchSnapshot: { query: string; products: SearchProduct[] } | null
}

type AiContextState = SharedByScreens & {
    provider: AIProvider | null
    loadProvider: () => Promise<void>
    /** Null lets the user choose again. */
    setProvider: (provider: AIProvider | null) => Promise<void>
}

export const useAiContextStore = create<AiContextState>((set) => ({
    recipe: null,
    onlineRecipe: null,
    onlineRecipes: null,
    searchSnapshot: null,

    provider: null,

    loadProvider: async () => set({ provider: await getAIProvider() }),

    setProvider: async (provider) => {
        await setAIProvider(provider)
        set({ provider })
    },
}))

/** Lets the assistant know what this screen shows, for as long as the screen is there. */
export function useShareWithAssistant<Key extends keyof SharedByScreens>(key: Key, value: SharedByScreens[Key]) {
    useEffect(() => {
        useAiContextStore.setState({ [key]: value })
    }, [key, value])

    useEffect(() => () => useAiContextStore.setState({ [key]: null }), [key])
}
