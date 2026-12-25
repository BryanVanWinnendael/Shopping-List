import { Product, Products } from "@/features/shopping-list/types"

/** What the list needs from Firebase. Development and release builds each have their own SDK for it. */
export type ProductsDatabase = {
    /** Like the other changes, done when the server has it. Without a connection that can take long. */
    save: (product: Product) => Promise<void>
    /** Does nothing when somebody else has removed the product. */
    update: (id: string, changes: Partial<Product>) => Promise<void>
    remove: (id: string) => Promise<void>
    /** Calls back with the whole list, now and after every change on any phone. Null is an empty list. */
    watch: (onChange: (products: Products | null) => void, onError: (error: Error) => void) => Promise<void>
    watchConnection: (onChange: (isConnected: boolean) => void) => void
}
