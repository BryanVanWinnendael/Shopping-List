import { Alert, AppState } from "react-native"
import uuid from "react-native-uuid"
import { useHeaderStore } from "@/features/navigation/useHeaderStore"
import { recipesClient } from "@/features/recipes/api"
import { ChangedRecipe, Ingredient, NewRecipe } from "@/features/recipes/types"
import { useRecipesStore } from "@/features/recipes/useRecipesStore"
import { storageClient } from "@/lib/imageStorage"
import { ErrorHandler } from "@/lib/http"
import { hideToast, showUndo, UNDO_MS } from "@/lib/toast"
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

/** Also in the title of the screen. */
function changeRecipeCount(change: number) {
    const { total, setTotal } = useRecipesStore.getState()
    if (total === null) return

    setTotal(total + change)
    useHeaderStore.getState().setHeaderText("recipes", `${total + change} Recipes`)
}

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
    const [uploaded, ingredients] = await Promise.all([
        image && uploadPhoto(image, id),
        uploadIngredientPhotos(recipe.ingredients, id),
    ])
    const banner = image ? (uploaded ?? "") : recipe.banner
    const created = await recipesClient.createRecipe({ ...recipe, id, banner, ingredients }, onError)

    if (created) {
        useRecipesStore.getState().addRecipe(created)
        changeRecipeCount(1)
    }
    return created
}

/** Gives the changed recipe, or null when it failed. `unusedPhotos` are the urls of photos to delete. */
export async function updateRecipe(
    { image, ...recipe }: ChangedRecipe,
    unusedPhotos: string[] = [],
    onError?: ErrorHandler
) {
    const [banner, ingredients] = await Promise.all([
        image ? uploadPhoto(image, recipe.id) : recipe.banner,
        uploadIngredientPhotos(recipe.ingredients, recipe.id),
    ])
    const updated = await recipesClient.updateRecipe(recipe.id, { ...recipe, banner, ingredients }, onError)
    if (!updated) return null

    useRecipesStore.getState().updateRecipe(toRecipeSummary(updated))
    // Nobody has to wait for this, and before this moment the recipe still used them.
    for (const url of unusedPhotos) void storageClient.deleteRecipeImage(recipe.id, { url })
    return updated
}

/** Deletes that wait until the user can't undo them anymore. */
const waiting = new Map<string, () => void>()

// A little longer than the toast, so a tap at the last moment still counts.
const DELETE_AFTER_MS = UNDO_MS + 500

// Whoever leaves the app doesn't tap undo anymore, and the phone may close the app.
AppState.addEventListener("change", (state) => {
    if (state !== "background" || !waiting.size) return
    for (const deleteNow of [...waiting.values()]) deleteNow()
    hideToast()
})

/** Gone right away, and the user can undo that for a few seconds. Gives false when it isn't allowed. */
export function deleteRecipe(id: string) {
    const { favoriteRecipes, hideRecipe } = useRecipesStore.getState()

    if (favoriteRecipes.some((favorite) => favorite.id === id)) {
        Alert.alert("Can't delete a favorite", "Remove it from your favorites first.", [{ text: "OK" }])
        return false
    }
    if (waiting.has(id)) return true

    hideRecipe(id)
    changeRecipeCount(-1)

    const stopWaiting = () => {
        clearTimeout(timer)
        return waiting.delete(id)
    }
    const deleteNow = () => {
        if (stopWaiting()) void deleteFromServer(id)
    }
    const timer = setTimeout(deleteNow, DELETE_AFTER_MS)
    waiting.set(id, deleteNow)

    showUndo("Recipe deleted", () => {
        hideToast()
        if (stopWaiting()) bringBack(id)
    })
    return true
}

function bringBack(id: string) {
    useRecipesStore.getState().unhideRecipe(id)
    changeRecipeCount(1)
}

/** When it fails, the user sees why and the recipe comes back. */
async function deleteFromServer(id: string) {
    if (!(await recipesClient.deleteRecipe(id))) return bringBack(id)

    const { deleteRecipe: deleteFromStore, unhideRecipe } = useRecipesStore.getState()
    deleteFromStore(id)
    unhideRecipe(id)
    // Last, so a recipe never loses its photos when it can't be deleted.
    void storageClient.deleteRecipeStorage(id)
}
