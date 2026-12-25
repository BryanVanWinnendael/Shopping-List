import { create } from "zustand"
import { Products } from "@/features/shopping-list/types"

type ProductsListState = {
    /** Null until the list has loaded. */
    products: Products | null
    setProducts: (products: Products) => void
    /** Changes wait on this phone until the connection is back. */
    isOffline: boolean
}

export const useProductsListStore = create<ProductsListState>((set) => ({
    products: null,
    setProducts: (products) => set({ products }),
    isOffline: false,
}))
