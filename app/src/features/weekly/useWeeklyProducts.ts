import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { categoryClient } from "@/features/categories/api"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import { cleanName } from "@/features/shopping-list/productActions"
import { weeklyClient } from "@/features/weekly/api"
import { changeWeeklyProducts, weeklyQuery } from "@/features/weekly/weeklyQueries"
import { useQueryError } from "@/hooks/useQueryError"
import { useRefresh } from "@/hooks/useRefresh"
import { WeeklyProduct } from "@/types/generated/models/weekly_product"

const NO_PRODUCTS: WeeklyProduct[] = []

/** The weekly products of the user, and what the weekly screen does with them. */
export function useWeeklyProducts() {
    const user = useSettingsStore((state) => state.user)
    const query = useQuery(weeklyQuery(user))
    const error = useQueryError(query, "Couldn't load the weekly list")
    const { refreshing, refresh } = useRefresh(query.refetch)

    const [product, setProduct] = useState("")
    const [adding, setAdding] = useState(false)

    const add = async () => {
        if (!product.trim() || !user) return

        setAdding(true)
        const name = cleanName(product)
        const predicted = await categoryClient.getCategory(name)
        const category = predicted?.category ?? "remaining"

        const created = await weeklyClient.createWeeklyProduct({ product: name, user, category })
        // What the user typed stays there when it failed, to try again.
        if (created) {
            changeWeeklyProducts(user, (products) => [...products, created])
            setProduct("")
        }
        setAdding(false)
    }

    const remove = async (id: string) => {
        if (!user || !(await weeklyClient.deleteWeeklyProduct(id))) return
        changeWeeklyProducts(user, (products) => products.filter((item) => item.id !== id))
    }

    return {
        products: query.data ?? NO_PRODUCTS,
        loading: query.isLoading,
        error,
        refreshing,
        refresh,
        product,
        setProduct,
        adding,
        add,
        remove,
    }
}
