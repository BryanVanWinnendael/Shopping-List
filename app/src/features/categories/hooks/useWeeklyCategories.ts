import { useCallback, useEffect, useState } from "react"
import Toast from "react-native-toast-message"
import { useBottomSheet } from "@/components/bottom-sheet/useBottomSheet"
import { categoryClient } from "@/features/categories/api"
import { weeklyClient } from "@/features/weekly/api"
import { useWeeklyStore } from "@/features/weekly/useWeeklyStore"
import { Category } from "@/types/generated/models/category"
import { WeeklyProduct } from "@/types/generated/models/weekly_product"

/** The weekly products of everyone, to correct their categories. */
export function useWeeklyCategories() {
    const sheet = useBottomSheet()
    const [selected, setSelected] = useState<WeeklyProduct | null>(null)
    const [weeklyProducts, setWeeklyProducts] = useState<WeeklyProduct[] | null>(null)
    const [loading, setLoading] = useState(false)

    const getWeeklyProducts = useCallback(async () => {
        setLoading(true)
        const response = await weeklyClient.getWeeklyProducts()
        setWeeklyProducts((current) => response ?? current ?? [])
        setLoading(false)
    }, [])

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
        await categoryClient.createCategory({ category, product: selected.product })
        close()

        if (!updated) {
            Toast.show({ type: "error", text1: "Error: Category failed to update" })
            return
        }

        setWeeklyProducts(
            (current) => current?.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)) ?? null
        )
        useWeeklyStore.getState().updateWeeklyProduct(updated)
    }

    return {
        states: { loading, weeklyProducts },
        actions: { open, close, updateCategory, getWeeklyProducts },
        sheetRef: sheet.sheetRef,
    }
}
