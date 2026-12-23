import { useCallback, useEffect, useState } from "react"
import { categoryClient } from "@/lib/category"
import { weeklyClient } from "@/lib/weekly"
import { useWeeklyStore } from "@/stores/useWeeklyStore"
import { useSettingsStore } from "@/stores/useSettingsStore"
import { WeeklyProduct } from "@/types/generated/models/weekly_product"
import { CreateWeeklyProductRequest } from "@/types/generated/contracts/weekly-products"

export function useWeeklyProducts() {
    const { user } = useSettingsStore()
    const { setWeeklyProducts, weeklyProducts } = useWeeklyStore()

    const [product, setProduct] = useState("")
    const [loading, setLoading] = useState(false)

    const getWeeklyProducts = useCallback(async () => {
        if (!user) return
        setLoading(true)

        const response = await weeklyClient.getWeeklyProductsByUser(user)
        if (response) {
            setWeeklyProducts(response)
        }

        setLoading(false)
    }, [])

    const createWeeklyProduct = async () => {
        if (!product.trim() || !user) return
        setLoading(true)

        let trimmed = product.trim()
        if (trimmed.endsWith(".")) {
            trimmed = trimmed.slice(0, -1)
        }

        const responseCategory = await categoryClient.getCategory(trimmed)
        if (!responseCategory) {
            setLoading(false)
            return
        }

        const newWeeklyProduct: CreateWeeklyProductRequest = {
            product: trimmed,
            user,
            category: responseCategory.category,
        }

        const weeklyResponse = await weeklyClient.createWeeklyProduct(newWeeklyProduct)
        if (weeklyResponse) {
            setWeeklyProducts([...weeklyProducts, weeklyResponse])
        }

        setProduct("")
        setLoading(false)
    }

    const deleteWeeklyProduct = async (id?: string | null) => {
        if (!id) return
        setLoading(true)

        const response = await weeklyClient.deleteWeeklyProduct(id)
        if (response) {
            setWeeklyProducts(weeklyProducts.filter((weeklyProduct) => weeklyProduct.id !== response.id))
        }

        setLoading(false)
    }

    const updateWeeklyProduct = async (weeklyProduct: WeeklyProduct) => {
        const id = weeklyProduct?.id
        if (!id) return
        setLoading(true)

        const updated = weeklyProducts.map((item) => (item.id === id ? { ...item, ...weeklyProduct } : item))

        setWeeklyProducts(updated)

        setLoading(false)
    }

    useEffect(() => {
        if (weeklyProducts.length === 0) getWeeklyProducts()
    }, [])

    return {
        states: {
            product,
            weeklyProducts,
            loading,
        },
        actions: {
            setProduct,
            getWeeklyProducts,
            createWeeklyProduct,
            deleteWeeklyProduct,
            updateWeeklyProduct,
        },
    }
}
