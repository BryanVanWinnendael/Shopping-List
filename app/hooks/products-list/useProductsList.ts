import uuid from "react-native-uuid"
import {
    createProduct as createFirebaseProduct,
    deleteProduct as deleteFirebaseProduct,
    getProducts as getFirebaseProducts,
} from "@/lib/firebase"
import { useSettingsStore } from "@/stores/useSettingsStore"
import { Product } from "@/types/list"
import * as ImagePicker from "expo-image-picker"
import { storageClient } from "@/lib/storage"
import { useEffect, useState } from "react"
import { useProductsListStore } from "@/stores/useProductsListStore"
import { pushNotification } from "@/hooks/notifications/useNotifications"
import { Category } from "@/types/generated/models/category"

// The products listener is app-wide: attach it once, no matter how many
// components using this hook mount before the first snapshot arrives.
let listening = false

export const listenToProducts = () => {
    if (listening) return
    listening = true
    getFirebaseProducts(useProductsListStore.getState().setProducts).catch(() => {
        // Allow the next mount to try again.
        listening = false
    })
}

// Plain function (no hook): list rows call this without subscribing to any store.
export const deleteProduct = async (product: Product) => {
    await deleteFirebaseProduct(product)
    pushNotification("removed")
}

const cleanName = (name: string) => name.trim().replace(/\.$/, "")

export function useProductsList() {
    const user = useSettingsStore((state) => state.user)

    const [loading, setLoading] = useState<boolean>(false)

    const createText = (product?: string | null, category?: Category | null, recipe?: Product["recipe"]) => {
        if (!user || !product) return

        return {
            id: uuid.v4(),
            name: cleanName(product),
            type: "text",
            user: user,
            date: Date.now(),
            category: category ?? "remaining",
            recipe: recipe ?? null,
        } as Product
    }

    // url is used for existing images
    const createImage = async (
        product?: string | null,
        url?: string | null,
        image?: ImagePicker.ImagePickerAsset | null,
        recipe?: Product["recipe"]
    ) => {
        if (!user) return

        const id = uuid.v4()
        let uploadUrl

        if (image) {
            const response = await storageClient.uploadListImage(image, id)
            uploadUrl = response?.large
        }

        return {
            id,
            name: product ? cleanName(product) : "",
            type: "image",
            user: user,
            date: Date.now(),
            url: uploadUrl ?? url,
            category: "remaining",
            recipe: recipe ?? null,
        } as Product
    }

    const createProduct = async (
        product?: string | null,
        url?: string | null,
        image?: ImagePicker.ImagePickerAsset | null,
        category?: Category | null,
        recipe?: Product["recipe"]
    ) => {
        setLoading(true)

        try {
            const newProduct =
                url || image ? await createImage(product, url, image, recipe) : createText(product, category, recipe)

            if (newProduct) {
                await createFirebaseProduct(newProduct)
                pushNotification("added")
            }
        } finally {
            // Always clear the spinner, also when the upload or write fails.
            setLoading(false)
        }
    }

    useEffect(listenToProducts, [])

    return {
        actions: {
            createProduct,
            deleteProduct,
        },
        states: {
            loading,
        },
    }
}
