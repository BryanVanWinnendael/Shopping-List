import { create } from "zustand"
import { WeeklyProduct } from "@/types/generated/models/weekly_product"

type WeeklyState = {
    weeklyProducts: WeeklyProduct[]
    setWeeklyProducts: (products: WeeklyProduct[]) => void
    updateWeeklyProduct: (product: WeeklyProduct) => void
}

export const useWeeklyStore = create<WeeklyState>((set) => ({
    weeklyProducts: [],

    setWeeklyProducts: (weeklyProducts) => set({ weeklyProducts }),

    updateWeeklyProduct: (product) =>
        set((state) => ({
            weeklyProducts: state.weeklyProducts.map((item) =>
                item.id === product.id ? { ...item, ...product } : item
            ),
        })),
}))
