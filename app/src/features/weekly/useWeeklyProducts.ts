import { useCallback, useEffect, useState } from "react"
import { categoryClient } from "@/features/categories/api"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import { cleanName } from "@/features/shopping-list/productActions"
import { weeklyClient } from "@/features/weekly/api"
import { useWeeklyStore } from "@/features/weekly/useWeeklyStore"
import { useLoadError } from "@/hooks/useLoadError"

/** The weekly products of the user, and what the weekly screen does with them. */
export function useWeeklyProducts() {
    const user = useSettingsStore((state) => state.user)
    const { setWeeklyProducts, weeklyProducts } = useWeeklyStore()

    const [product, setProduct] = useState("")
    // Without products, the first load starts right after the first render.
    const [loading, setLoading] = useState(!!user && weeklyProducts.length === 0)

    const { error, onError, clearError } = useLoadError("Couldn't load the weekly list", !weeklyProducts.length)

    const getWeeklyProducts = useCallback(async () => {
        if (!user) return

        setLoading(true)
        const response = await weeklyClient.getWeeklyProductsByUser(user, onError)
        if (response) {
            clearError()
            setWeeklyProducts(response)
        }
        setLoading(false)
    }, [user, setWeeklyProducts, onError, clearError])

    const createWeeklyProduct = async () => {
        if (!product.trim() || !user) return

        setLoading(true)
        const name = cleanName(product)
        const predicted = await categoryClient.getCategory(name)

        const created = await weeklyClient.createWeeklyProduct({
            product: name,
            user,
            category: predicted?.category ?? "remaining",
        })
        // What the user typed stays there when it failed, to try again.
        if (created) {
            clearError()
            setWeeklyProducts([...weeklyProducts, created])
            setProduct("")
        }
        setLoading(false)
    }

    const deleteWeeklyProduct = async (id?: string | null) => {
        if (!id) return

        setLoading(true)
        const deleted = await weeklyClient.deleteWeeklyProduct(id)
        if (deleted) setWeeklyProducts(weeklyProducts.filter((item) => item.id !== deleted.id))
        setLoading(false)
    }

    useEffect(() => {
        if (weeklyProducts.length === 0) void getWeeklyProducts()
    }, [])

    return {
        states: { product, weeklyProducts, loading, error },
        actions: { setProduct, getWeeklyProducts, createWeeklyProduct, deleteWeeklyProduct },
    }
}
