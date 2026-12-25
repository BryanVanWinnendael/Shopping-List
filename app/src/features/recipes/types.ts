import { ImagePickerAsset } from "expo-image-picker"
import {
    CreateRecipeRequest as GeneratedCreateRecipeRequest,
    UpdateRecipeRequest as GeneratedUpdateRecipeRequest,
} from "@/types/generated/contracts/recipes"
import { Ingredient as GeneratedIngredient } from "@/types/generated/models/ingredient"
import { MealType } from "@/types/generated/models/meal_type"

/** With a photo that still has to be uploaded. */
export type Ingredient = GeneratedIngredient & { image?: ImagePickerAsset }

/** What `createRecipe` and `updateRecipe` take: `image` is a new banner to upload. */
type WithPhotos<Request> = Omit<Request, "ingredients"> & {
    image?: ImagePickerAsset | null
    ingredients?: Ingredient[] | null
}
export type NewRecipe = WithPhotos<GeneratedCreateRecipeRequest>
export type ChangedRecipe = WithPhotos<GeneratedUpdateRecipeRequest> & { id: string }

export type FilterStates = {
    country?: string
    mealType: MealType
    public: boolean
    time?: number | null
    isSaved?: boolean
}

export type Country = {
    name: string
    flag: string
}
