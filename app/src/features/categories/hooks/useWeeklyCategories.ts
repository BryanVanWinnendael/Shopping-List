import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { useBottomSheet } from "@/components/bottom-sheet/useBottomSheet"
import { categoryClient } from "@/features/categories/api"
import { weeklyClient } from "@/features/weekly/api"
import { allWeeklyQuery, replaceWeeklyProduct } from "@/features/weekly/weeklyQueries"
import { useQueryError } from "@/hooks/useQueryError"
import { useRefresh } from "@/hooks/useRefresh"
import { Category } from "@/types/generated/models/category"
import { WeeklyProduct } from "@/types/generated/models/weekly_product"

/** The weekly products of everyone, to correct their categories. */
export function useWeeklyCategories() {
    const { sheetRef, open: openSheet, close } = useBottomSheet()
    const [selected, setSelected] = useState<WeeklyProduct | null>(null)

    const query = useQuery(allWeeklyQuery)
    const error = useQueryError(query, "Couldn't load the weekly products")
    const { refreshing, refresh } = useRefresh(query.refetch)

    const open = (product: WeeklyProduct) => {
        setSelected(product)
        openSheet()
    }

    const updateCategory = async (category: Category) => {
        if (!selected) return

        const updated = await weeklyClient.updateWeeklyProductCategory(selected.id, { category })
        if (updated) {
            await categoryClient.createCategory({ category, product: selected.product })
            replaceWeeklyProduct(updated)
        }
        close()
    }

    return { products: query.data ?? null, error, refreshing, refresh, open, updateCategory, sheetRef }
}
