import { Products } from "@/features/shopping-list/types"
import { Category } from "@/types/generated/models/category"

/** The categories in the order they are on the list. */
export const CATEGORY_ORDER: Category[] = [
    "remaining",
    "bread",
    "housekeeping",
    "drinks",
    "meat",
    "fish",
    "fruit/vegetables",
    "fridge",
    "dairy",
    "world",
    "breakfast",
    "snacks",
    "carbs",
    "sugar/desserts",
    "sauce/spices",
    "preserved",
    "hygiene",
    "freezer",
]

export const sortProductsByCategory = (products: Products | null): Products => {
    if (!products) return {}

    return Object.fromEntries(
        Object.entries(products).sort(
            ([, a], [, b]) => CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category)
        )
    )
}
