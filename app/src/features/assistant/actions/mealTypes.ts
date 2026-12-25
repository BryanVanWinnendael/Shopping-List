import { MEAL_TYPES } from "@/features/recipes/constants"
import { MealType } from "@/types/generated/models/meal_type"

/** The meal types the model may choose from. */
export const ASSISTANT_MEAL_TYPES: MealType[] = MEAL_TYPES.filter((type) => type !== "Any")
