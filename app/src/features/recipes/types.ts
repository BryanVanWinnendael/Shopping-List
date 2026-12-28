import { ImagePickerAsset } from "expo-image-picker"
import {
    CreateRecipeRequest as GeneratedCreateRecipeRequest,
    UpdateRecipeRequest as GeneratedUpdateRecipeRequest,
} from "@/types/generated/contracts/recipes"
import { Ingredient as GeneratedIngredient } from "@/types/generated/models/ingredient"
import { MealType } from "@/types/generated/models/meal_type"
import { Recipe } from "@/types/generated/models/recipe"

/** With a photo that still has to be uploaded. */
export type Ingredient = GeneratedIngredient & { image?: ImagePickerAsset }

/** What `createRecipe` and `updateRecipe` take: `image` is a new banner to upload. */
type WithPhotos<Request> = Omit<Request, "ingredients"> & {
    image?: ImagePickerAsset | null
    ingredients?: Ingredient[] | null
}
export type NewRecipe = WithPhotos<GeneratedCreateRecipeRequest>
export type ChangedRecipe = WithPhotos<GeneratedUpdateRecipeRequest> & { id: string }

/** What the page of a recipe shows: one of the user's app, or one from the internet. */
export type RecipePage = Pick<
    Recipe,
    "id" | "title" | "public" | "ingredients" | "instructions" | "source" | "mealType" | "country" | "time" | "persons"
>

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
