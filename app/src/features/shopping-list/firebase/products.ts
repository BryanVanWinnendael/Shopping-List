import { categoryClient } from "@/features/categories/api"
import { sortProductsByCategory } from "@/features/categories/categoryOrder"
import { logsClient } from "@/features/logs/api"
import { ProductsDatabase } from "@/features/shopping-list/firebase/types"
import { Product, Products } from "@/features/shopping-list/types"
import { storageClient } from "@/lib/imageStorage"
import { Action } from "@/types/generated/models/action"
import { Category } from "@/types/generated/models/category"

// Only the one that is needed: the native SDK doesn't exist in Expo Go.
const { database }: { database: ProductsDatabase } = __DEV__ ? require("./dev") : require("./native")

/** Runs a change and logs it, also when it fails. Never throws. */
const logged = async (action: Action, description: string, change: () => Promise<void>) => {
    try {
        await change()
        await logsClient.createLog(description, action)
    } catch (error) {
        if (__DEV__) console.error(error)
        await logsClient.createLog(`Error: ${description} ${error}`, action, true)
    }
}

export const createProduct = async (product: Product) => {
    if (product.type === "text" && product.category === "remaining") {
        const response = await categoryClient.getCategory(product.name)
        if (response) product.category = response.category
    }

    await logged("POST", `${JSON.stringify(product)} added to list by ${product.user}`, () => database.save(product))
}

/** Without a log or a category check. */
export const createTestProduct = (product: Product) => database.save(product)

export const updateProduct = (product: Product) =>
    logged("PUT", `Update product for ${JSON.stringify(product)}`, () => database.save(product))

/** Also teaches the model, so the next product with this name gets it right away. */
export const updateCategory = async (product: Product, category: Category) => {
    const updated = { ...product, category }

    await logged("PUT", `Update category for ${JSON.stringify(updated)}`, async () => {
        await database.save(updated)
        await categoryClient.createCategory({ product: product.name, category })
    })
}

export const deleteProduct = (product: Product) =>
    logged("DELETE", `${JSON.stringify(product)} deleted`, async () => {
        await database.remove(product.id)
        if (product.type === "image" && product.url) {
            await storageClient.deleteListImage(product.id, { url: product.url })
        }
    })

/** Keeps calling back with the list, sorted by category. */
export const watchProducts = async (onChange: (products: Products) => void) => {
    let isLogged = false

    await database.watch(
        (products) => {
            onChange(sortProductsByCategory(products))

            // Log the initial load only, not a request for every change on every device.
            if (isLogged) return
            isLogged = true
            void logsClient.createLog("Get product list", "GET")
        },
        (error) => void logsClient.createLog(`Error: get product list ${error.message}`, "GET", true)
    )
}
