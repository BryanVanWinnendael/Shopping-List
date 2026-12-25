import { ImagePickerAsset } from "expo-image-picker"
import uuid from "react-native-uuid"
import { pushNotification } from "@/features/notifications/useNotifications"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import * as firebase from "@/features/shopping-list/firebase/products"
import { Product } from "@/features/shopping-list/types"
import { useProductsListStore } from "@/features/shopping-list/useProductsListStore"
import { storageClient } from "@/lib/imageStorage"
import { Category } from "@/types/generated/models/category"

// Plain functions (no hooks), so list rows can call them without subscribing to any store.

// The listener is app-wide: attach it once, no matter how often this is called.
let listening = false

export const listenToProducts = () => {
    if (listening) return
    listening = true

    firebase.watchProducts(useProductsListStore.getState().setProducts).catch(() => {
        // Allow the next call to try again.
        listening = false
    })
}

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

export async function addProduct({ name, category, recipe = null, image, url }: NewProduct) {
    const { user } = useSettingsStore.getState()
    const hasImage = !!image || !!url
    if (!user || (!name && !hasImage)) return

    // Tries again in case watching the list failed before.
    listenToProducts()

    const id = uuid.v4()
    const product: Product = {
        id,
        name: cleanName(name ?? ""),
        type: hasImage ? "image" : "text",
        user,
        date: Date.now(),
        category: (!hasImage && category) || "remaining",
        recipe,
    }
    if (hasImage) {
        const uploaded = image ? await storageClient.uploadListImage(image, id) : null
        product.url = uploaded?.large ?? url
    }

    await firebase.createProduct(product)
    void pushNotification("added")
}

export async function renameProduct(product: Product, newName: string) {
    const name = cleanName(newName)
    if (name && name !== product.name) await firebase.updateProduct({ ...product, name })
}

export async function deleteProduct(product: Product) {
    await firebase.deleteProduct(product)
    void pushNotification("removed")
}
