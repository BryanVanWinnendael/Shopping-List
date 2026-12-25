import { useCallback, useEffect, useState } from "react"
import { categoryClient } from "@/features/categories/api"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import { cleanName } from "@/features/shopping-list/productActions"
import { weeklyClient } from "@/features/weekly/api"
import { useWeeklyStore } from "@/features/weekly/useWeeklyStore"

/** The weekly products of the user, and what the weekly screen does with them. */
export function useWeeklyProducts() {
    const user = useSettingsStore((state) => state.user)
    const { setWeeklyProducts, weeklyProducts } = useWeeklyStore()

    const [product, setProduct] = useState("")
    // Without products, the first load starts right after the first render.
    const [loading, setLoading] = useState(!!user && weeklyProducts.length === 0)

    const getWeeklyProducts = useCallback(async () => {
        if (!user) return

        setLoading(true)
        const response = await weeklyClient.getWeeklyProductsByUser(user)
        if (response) setWeeklyProducts(response)
        setLoading(false)
    }, [user, setWeeklyProducts])

    const createWeeklyProduct = async () => {
        if (!product.trim() || !user) return

        setLoading(true)
        const name = cleanName(product)
        const predicted = await categoryClient.getCategory(name)

        if (predicted) {
            const created = await weeklyClient.createWeeklyProduct({
                product: name,
                user,
                category: predicted.category,
            })
            if (created) setWeeklyProducts([...weeklyProducts, created])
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
        states: { product, weeklyProducts, loading },
        actions: { setProduct, getWeeklyProducts, createWeeklyProduct, deleteWeeklyProduct },
    }
}
