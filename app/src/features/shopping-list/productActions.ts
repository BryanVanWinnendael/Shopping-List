import { ImagePickerAsset } from "expo-image-picker"
import uuid from "react-native-uuid"
import { categoryClient } from "@/features/categories/api"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import { isConnected, startSync, submit } from "@/features/shopping-list/sync/sync"
import { Product } from "@/features/shopping-list/types"
import { hideToast, showUndo, UNDO_MS } from "@/lib/toast"
import { Category } from "@/types/generated/models/category"

// Plain functions (no hooks), so list rows can call them without subscribing to any store.
// They all work without internet: see sync/sync.ts.

export const listenToProducts = () => void startSync()

/** Without the spaces around it and the period that the keyboard adds. */
export const cleanName = (name: string) => name.trim().replace(/\.$/, "")

type NewProduct = {
    name?: string | null
    /** Left out, the model picks one. */
    category?: Category | null
    /** Groups the product under this recipe on the list. */
    recipe?: Product["recipe"]
    /** A new photo to upload. */
    image?: ImagePickerAsset | null
    /** A photo that is online already. */
    url?: string | null
}

/** Gives false when there is nothing to add, or nobody to add it for. */
export async function addProduct({ name, category, recipe = null, image, url }: NewProduct) {
    const { user } = useSettingsStore.getState()
    const hasImage = !!image || !!url
    if (!user || (!name && !hasImage)) return false

    const product: Product = {
        id: uuid.v4(),
        name: cleanName(name ?? ""),
        type: hasImage ? "image" : "text",
        user,
        date: Date.now(),
        category: (!hasImage && category) || "remaining",
        recipe,
    }
    if (hasImage) product.url = image?.uri ?? url

    await insertProduct(product, image)
    return true
}

/** Puts a product on the list. Without a category, the model picks one. */
export async function insertProduct(product: Product, photo?: ImagePickerAsset | null) {
    let needsCategory = product.type === "text" && product.category === "remaining"

    // Asked first, so the product lands in the right place. Without internet that has to wait.
    if (needsCategory && isConnected()) {
        const predicted = await categoryClient.getCategory(product.name)
        if (predicted) {
            product = { ...product, category: predicted.category }
            needsCategory = false
        }
    }

    await submit(product.id, { kind: "add", product, photo, needsCategory })
}

export async function renameProduct(product: Product, newName: string) {
    const name = cleanName(newName)
    if (name && name !== product.name) await changeProduct(product, { name })
}

export const changeProduct = ({ id, name }: Product, changes: Partial<Product>) =>
    submit(id, { kind: "update", changes, name })

/** Also teaches the model, so the next product with this name gets it right away. */
export const changeCategory = ({ id, name }: Product, category: Category) =>
    submit(id, { kind: "update", changes: { category }, name, teach: true })

export const removeProduct = ({ id, name }: Product) => submit(id, { kind: "remove", name })

// Removed while the undo toast is there. "Undo" brings all of them back.
let removed: Product[] = []
let removedTimer: ReturnType<typeof setTimeout> | undefined

/** Removes the product, and lets the user undo that for a few seconds. */
export function deleteProduct(product: Product) {
    void removeProduct(product)

    removed = [...removed.filter(({ id }) => id !== product.id), product]
    clearTimeout(removedTimer)
    removedTimer = setTimeout(() => (removed = []), UNDO_MS)

    const [first, ...others] = removed
    showUndo(others.length ? `${removed.length} products removed` : `${first.name || "Photo"} removed`, undoDelete)
}

function undoDelete() {
    // The same products, so they return to their old place. The others don't need to hear about it.
    for (const product of removed) void submit(product.id, { kind: "add", product, quiet: true })
    removed = []
    clearTimeout(removedTimer)
    hideToast()
}
