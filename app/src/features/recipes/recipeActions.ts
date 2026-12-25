import { Alert } from "react-native"
import uuid from "react-native-uuid"
import { useHeaderStore } from "@/features/navigation/useHeaderStore"
import { recipesClient } from "@/features/recipes/api"
import { ChangedRecipe, Ingredient, NewRecipe } from "@/features/recipes/types"
import { useRecipesStore } from "@/features/recipes/useRecipesStore"
import { storageClient } from "@/lib/imageStorage"
import { ErrorHandler } from "@/lib/http"
import { showProgress, showSuccess } from "@/lib/toast"
import { delay } from "@/lib/utils"
import { Recipe } from "@/types/generated/models/recipe"
import { RecipeSummary } from "@/types/generated/models/recipe_summary"

// Creating, changing and deleting recipes: photos first, then the recipe, then the store.

export const toRecipeSummary = (recipe: Recipe): RecipeSummary => ({
    id: recipe.id,
    user: recipe.user,
    title: recipe.title,
    public: recipe.public,
    banner: recipe.banner,
    time: recipe.time,
    mealType: recipe.mealType,
    country: recipe.country,
    persons: recipe.persons,
    isSaved: recipe.isSaved,
})

const showRecipeCount = () =>
    useHeaderStore.getState().setHeaderText("recipes", `${useRecipesStore.getState().recipes.length} Recipes`)

const uploadPhoto = async (...args: Parameters<typeof storageClient.uploadRecipeImage>) =>
    (await storageClient.uploadRecipeImage(...args))?.large ?? null

const uploadIngredientPhotos = (ingredients: Ingredient[] | null | undefined, recipeId: string) =>
    ingredients &&
    Promise.all(
        ingredients.map(async ({ image, ...ingredient }) =>
            image ? { ...ingredient, url: await uploadPhoto(image, recipeId) } : ingredient
        )
    )

/** Gives the new recipe, or null when it failed: then the user sees why, unless `onError` does something else. */
export async function createRecipe({ image, ...recipe }: NewRecipe, onError?: ErrorHandler) {
    if (!recipe.title || !recipe.user) return null

    const id = uuid.v4()
    const banner = image ? ((await uploadPhoto(image, id)) ?? "") : recipe.banner
    const ingredients = await uploadIngredientPhotos(recipe.ingredients, id)
    const created = await recipesClient.createRecipe({ ...recipe, id, banner, ingredients }, onError)

    if (created) {
        useRecipesStore.getState().addRecipe(created)
        showRecipeCount()
    }
    return created
}

/** Gives the changed recipe, or null when it failed. `unusedPhotos` are the urls of photos to delete. */
export async function updateRecipe(
    { image, ...recipe }: ChangedRecipe,
    unusedPhotos: string[] = [],
    onError?: ErrorHandler
) {
    const banner = image ? await uploadPhoto(image, recipe.id) : recipe.banner
    const ingredients = await uploadIngredientPhotos(recipe.ingredients, recipe.id)
    await Promise.all(unusedPhotos.map((url) => storageClient.deleteRecipeImage(recipe.id, { url })))

    const updated = await recipesClient.updateRecipe(recipe.id, { ...recipe, banner, ingredients }, onError)
    if (updated) useRecipesStore.getState().updateRecipe(toRecipeSummary(updated))
    return updated
}

/** Tells the user how it goes. Gives true when the recipe is gone. */
export async function deleteRecipe(id: string) {
    const { favoriteRecipes, deleteRecipe: deleteFromStore } = useRecipesStore.getState()

    if (favoriteRecipes.some((favorite) => favorite.id === id)) {
        Alert.alert("Failed to delete recipe", "Please unfavorite the recipe first.", [{ text: "OK" }])
        return false
    }

    showProgress("Deleting recipe")

    if (!(await storageClient.deleteRecipeStorage(id)) || !(await recipesClient.deleteRecipe(id))) return false

    await delay(2000)

    deleteFromStore(id)
    showRecipeCount()
    showSuccess("Recipe deleted")
    return true
}
