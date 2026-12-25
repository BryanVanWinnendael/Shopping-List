import { useCallback, useEffect, useState } from "react"
import { useBottomSheet } from "@/components/bottom-sheet/useBottomSheet"
import { categoryClient } from "@/features/categories/api"
import { weeklyClient } from "@/features/weekly/api"
import { useWeeklyStore } from "@/features/weekly/useWeeklyStore"
import { useLoadError } from "@/hooks/useLoadError"
import { Category } from "@/types/generated/models/category"
import { WeeklyProduct } from "@/types/generated/models/weekly_product"

/** The weekly products of everyone, to correct their categories. */
export function useWeeklyCategories() {
    const sheet = useBottomSheet()
    const [selected, setSelected] = useState<WeeklyProduct | null>(null)
    const [weeklyProducts, setWeeklyProducts] = useState<WeeklyProduct[] | null>(null)
    const [loading, setLoading] = useState(false)

    const { error, onError, clearError } = useLoadError("Couldn't load the weekly products", !weeklyProducts?.length)

    const getWeeklyProducts = useCallback(async () => {
        setLoading(true)
        const response = await weeklyClient.getWeeklyProducts(onError)
        if (response) clearError()
        setWeeklyProducts((current) => response ?? current ?? [])
        setLoading(false)
    }, [onError, clearError])

    useEffect(() => {
        void getWeeklyProducts()
    }, [getWeeklyProducts])

    const open = (product: WeeklyProduct) => {
        setSelected(product)
        sheet.open()
    }

    const close = useCallback(() => {
        setSelected(null)
        sheet.close()
    }, [sheet])

    const updateCategory = async (category: Category) => {
        if (!selected?.id) return

        const updated = await weeklyClient.updateWeeklyProductCategory(selected.id, { category })
        if (updated) await categoryClient.createCategory({ category, product: selected.product })
        close()
        if (!updated) return

        setWeeklyProducts(
            (current) => current?.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)) ?? null
        )
        useWeeklyStore.getState().updateWeeklyProduct(updated)
    }

    return {
        states: { loading, weeklyProducts, error },
        actions: { open, close, updateCategory, getWeeklyProducts },
        sheetRef: sheet.sheetRef,
    }
}
