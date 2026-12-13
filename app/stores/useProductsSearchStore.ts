import { create } from "zustand"
import { ProductsSearchResponse } from "@/types/generated/contracts/products-search"

type SearchProductsState = {
    query: string | null
    setQuery: (query: string | null) => void
    products: ProductsSearchResponse
    setProducts: (products: ProductsSearchResponse) => void
}

export const useProductsSearchStore = create<SearchProductsState>((set, get) => ({
    products: {
        products: [],
        dateUpdated: "",
        page: 0,
        pageSize: 0,
        total: 0,
        totalPages: 0,
        category: "remaining",
        product: "",
    },
    query: null,

    setProducts: (products: ProductsSearchResponse) => {
        set({ products })
    },

    // Product rows clear the query on every press-out; skip the no-op updates.
    setQuery: (query: string | null) => {
        if (get().query === query) return
        set({ query })
    },
}))
