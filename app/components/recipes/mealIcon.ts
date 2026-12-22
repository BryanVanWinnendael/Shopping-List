import { CakeSlice, EggFried, LucideIcon, Sandwich, UtensilsCrossed } from "lucide-react-native"
import { MealType } from "@/types/generated/models/meal_type"

/** Lucide icon per meal type: the garden look never uses emoji as icons. */
export const MEAL_ICONS: Record<MealType, LucideIcon> = {
    Any: UtensilsCrossed,
    Breakfast: EggFried,
    Lunch: Sandwich,
    Dinner: UtensilsCrossed,
    Dessert: CakeSlice,
}
