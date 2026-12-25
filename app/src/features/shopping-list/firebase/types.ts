import { Product, Products } from "@/features/shopping-list/types"

/** What the list needs from Firebase. Development and release builds each have their own SDK for it. */
export type ProductsDatabase = {
    save: (product: Product) => Promise<void>
    remove: (id: string) => Promise<void>
    /** Calls back with the whole list, now and after every change on any phone. */
    watch: (onChange: (products: Products) => void, onError: (error: Error) => void) => Promise<void>
}
