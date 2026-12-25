import { create } from "zustand"
import { Products } from "@/features/shopping-list/types"

type ProductsListState = {
    /** Null until the list has loaded. */
    products: Products | null
    setProducts: (products: Products) => void
}

export const useProductsListStore = create<ProductsListState>((set) => ({
    products: null,
    setProducts: (products) => set({ products }),
}))
