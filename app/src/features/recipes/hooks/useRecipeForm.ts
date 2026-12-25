import { useCallback, useEffect, useState } from "react"
import { ImagePickerAsset } from "expo-image-picker"
import { cleanIngredients, cleanInstructions } from "@/features/recipes/recipeRows"
import { Country, Ingredient } from "@/features/recipes/types"
import { MealType } from "@/types/generated/models/meal_type"
import { Recipe } from "@/types/generated/models/recipe"

type RecipeFormValues = {
    title: string
    public: boolean
    /** The url of an uploaded photo, or a new one from this phone. */
    banner: string | ImagePickerAsset | null
    source: string
    mealType: MealType
    country: Country | null
    time: number
    persons: number
    ingredients: Ingredient[]
    instructions: string[]
}

/** "🇺🇸 United States" as a flag and a name. */
const toCountry = (text?: string | null): Country | null => {
    if (!text) return null
    const [flag, ...name] = text.split(" ")
    return { flag, name: name.join(" ") }
}

const toValues = (recipe?: Recipe): RecipeFormValues => ({
    title: recipe?.title ?? "",
    public: recipe?.public ?? true,
    banner: recipe?.banner || null,
    source: recipe?.source || "",
    mealType: recipe?.mealType || "Any",
    country: toCountry(recipe?.country),
    time: recipe?.time || 0,
    persons: recipe?.persons || 0,
    ingredients: recipe?.ingredients || [],
    instructions: recipe?.instructions || [],
})

/** What is filled in on the recipe form: empty for a new recipe, or everything of `recipe`. */
export function useRecipeForm(recipe?: Recipe) {
    const [values, setValues] = useState(() => toValues(recipe))
    /** Uploaded photos that are no longer used; they go when the recipe is saved. */
    const [unusedPhotos, setUnusedPhotos] = useState<string[]>([])

    const reset = useCallback(() => {
        setValues(toValues(recipe))
        setUnusedPhotos([])
    }, [recipe])

    // The recipe loads after the form is there, and can change while it is closed.
    useEffect(reset, [reset])

    const update = useCallback(
        (changes: Partial<RecipeFormValues>) => setValues((current) => ({ ...current, ...changes })),
        []
    )

    const releasePhoto = useCallback((url: string) => setUnusedPhotos((current) => [...current, url]), [])

    const setBanner = (banner: ImagePickerAsset | null) => {
        if (typeof values.banner === "string") releasePhoto(values.banner)
        update({ banner })
    }

    /** The fields as the server takes them. Rows left empty are not saved. */
    const toRequest = () => {
        const { banner, country, ingredients, instructions, ...rest } = values
        const isNewBanner = !!banner && typeof banner !== "string"

        return {
            ...rest,
            // An empty banner removes the one the recipe has.
            banner: isNewBanner ? null : (banner ?? (recipe ? "" : null)),
            image: isNewBanner ? banner : null,
            country: country ? `${country.flag} ${country.name}` : null,
            ingredients: cleanIngredients(ingredients),
            instructions: cleanInstructions(instructions),
        }
    }

    return { values, unusedPhotos, update, setBanner, releasePhoto, reset, toRequest }
}
