import { Alert } from "react-native"
import Toast from "react-native-toast-message"
import uuid from "react-native-uuid"
import { useHeaderStore } from "@/features/navigation/useHeaderStore"
import { recipesClient } from "@/features/recipes/api"
import { ChangedRecipe, Ingredient, NewRecipe } from "@/features/recipes/types"
import { useRecipesStore } from "@/features/recipes/useRecipesStore"
import { storageClient } from "@/lib/imageStorage"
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

/** Gives the new recipe, or null when it failed. */
export async function createRecipe({ image, ...recipe }: NewRecipe) {
    if (!recipe.title || !recipe.user) return null

    const id = uuid.v4()
    const created = await recipesClient.createRecipe({
        ...recipe,
        id,
        banner: image ? ((await uploadPhoto(image, id)) ?? "") : recipe.banner,
        ingredients: await uploadIngredientPhotos(recipe.ingredients, id),
    })

    if (created) {
        useRecipesStore.getState().addRecipe(created)
        showRecipeCount()
    }
    return created
}

/** Gives the changed recipe, or null when it failed. `unusedPhotos` are the urls of photos to delete. */
export async function updateRecipe({ image, ...recipe }: ChangedRecipe, unusedPhotos: string[] = []) {
    const banner = image ? await uploadPhoto(image, recipe.id) : recipe.banner
    const ingredients = await uploadIngredientPhotos(recipe.ingredients, recipe.id)
    await Promise.all(unusedPhotos.map((url) => storageClient.deleteRecipeImage(recipe.id, { url })))

    const updated = await recipesClient.updateRecipe(recipe.id, { ...recipe, banner, ingredients })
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

    Toast.show({ type: "success", text1: "Deleting Recipe...", autoHide: false })

    if (!(await storageClient.deleteRecipeStorage(id))) {
        Toast.show({ type: "error", text1: "Failed to delete Recipe Storage" })
        return false
    }
    if (!(await recipesClient.deleteRecipe(id))) {
        Toast.show({ type: "error", text1: "Failed to delete Recipe" })
        return false
    }

    await delay(2000)

    deleteFromStore(id)
    showRecipeCount()
    Toast.show({ type: "success", text1: "Recipe deleted successfully" })
    return true
}
