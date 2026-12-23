import { useCallback, useEffect, useRef, useState } from "react"
import { weeklyClient } from "@/lib/weekly"
import { categoryClient } from "@/lib/category"
import { Category } from "@/types/generated/models/category"
import { CreateCategoryRequest } from "@/types/generated/contracts/categories"
import { WeeklyProduct } from "@/types/generated/models/weekly_product"
import { UpdateWeeklyProductCategoryRequest } from "@/types/generated/contracts/weekly-products"
import { BottomSheetRef } from "@/components/native/bottom-sheet/appBottomSheet"

export function useWeeklyCategories() {
    const bottomSheetRef = useRef<BottomSheetRef>(null)

    const [selectedProduct, setSelectedProduct] = useState<WeeklyProduct | null>(null)
    const [weeklyProducts, setWeeklyProducts] = useState<WeeklyProduct[]>([])
    const [loading, setLoading] = useState(false)

    const getWeeklyProducts = useCallback(async () => {
        setLoading(true)

        const response = await weeklyClient.getWeeklyProducts()
        if (response) {
            setWeeklyProducts(response)
        }

        setLoading(false)
    }, [])

    const open = useCallback((weeklyProduct: WeeklyProduct) => {
        setSelectedProduct(weeklyProduct)
        bottomSheetRef.current?.expand()
    }, [])

    const close = useCallback(() => {
        setSelectedProduct(null)
        bottomSheetRef.current?.close()
    }, [])

    const updateCategory = async (category: Category) => {
        if (!selectedProduct?.id) return

        const updateRequest: UpdateWeeklyProductCategoryRequest = { category }
        const weeklyResponse = await weeklyClient.updateWeeklyProductCategory(selectedProduct.id, updateRequest)

        const createRequest: CreateCategoryRequest = {
            category,
            product: selectedProduct.product,
        }
        await categoryClient.createCategory(createRequest)

        close()
        return weeklyResponse
    }

    useEffect(() => {
        if (weeklyProducts.length === 0) getWeeklyProducts()
    }, [])

    return {
        states: {
            loading,
            weeklyProducts,
        },
        actions: {
            open,
            close,
            updateCategory,
            getWeeklyProducts,
        },
        refs: {
            bottomSheetRef,
        },
    }
}
