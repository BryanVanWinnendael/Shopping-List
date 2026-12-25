import { useCallback, useState } from "react"
import { useBottomSheet } from "@/components/bottom-sheet/useBottomSheet"
import { categoryClient } from "@/features/categories/api"
import { updateCategory as saveCategory } from "@/features/shopping-list/firebase/products"
import { Product } from "@/features/shopping-list/types"
import { Category } from "@/types/generated/models/category"

/** Correcting the categories of what is on the list, and training the model with it. */
export function useProductCategories() {
    const sheet = useBottomSheet()
    const [selected, setSelected] = useState<Product | null>(null)
    const [training, setTraining] = useState(false)

    const open = (product: Product) => {
        setSelected(product)
        sheet.open()
    }

    const close = useCallback(() => {
        setSelected(null)
        sheet.close()
    }, [sheet])

    const updateCategory = async (category: Category) => {
        if (!selected) return
        await saveCategory(selected, category)
        close()
    }

    const trainModel = async () => {
        setTraining(true)
        await categoryClient.trainModel()
        setTraining(false)
    }

    return {
        states: { training },
        actions: { open, close, updateCategory, trainModel },
        sheetRef: sheet.sheetRef,
    }
}
