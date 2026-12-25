import { create } from "zustand"

type HeaderState = {
    /** By route name. A route that isn't here has a fixed title, see the header. */
    headers: Record<"searchProducts" | "logs" | "recipes" | "online-recipes", string | null>
    /** Null brings the fixed title back. */
    setHeaderText: (route: keyof HeaderState["headers"], text: string | null) => void
}

export const useHeaderStore = create<HeaderState>((set) => ({
    headers: {
        searchProducts: "Search Products",
        logs: "Logs",
        recipes: "Recipes",
        "online-recipes": "Online Recipes",
    },

    setHeaderText: (route, text) => set((state) => ({ headers: { ...state.headers, [route]: text } })),
}))
