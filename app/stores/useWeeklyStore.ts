import { create } from "zustand"
import { WeeklyProduct } from "@/types/generated/models/weekly_product"

type WeeklyState = {
    weeklyProducts: WeeklyProduct[]
    setWeeklyProducts: (products: WeeklyProduct[]) => void
}

export const useWeeklyStore = create<WeeklyState>((set) => ({
    weeklyProducts: [],

    setWeeklyProducts: (weeklyProducts) => set({ weeklyProducts }),
}))
