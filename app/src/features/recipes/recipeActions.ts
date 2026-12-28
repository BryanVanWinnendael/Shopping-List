import { Alert, AppState } from "react-native"
import { ImagePickerAsset } from "expo-image-picker"
import uuid from "react-native-uuid"
import { recipesClient } from "@/features/recipes/api"
import { addRecipe, changeRecipe, removeRecipe } from "@/features/recipes/recipeQueries"
import { ChangedRecipe, Ingredient, NewRecipe } from "@/features/recipes/types"
import { useRecipesStore } from "@/features/recipes/useRecipesStore"
import { storageClient } from "@/lib/imageStorage"
import { ErrorHandler } from "@/lib/http"
import { hideToast, showUndo, UNDO_MS } from "@/lib/toast"

// Creating, changing and deleting recipes: photos first, then the recipe, then what the app shows.

type Photos = { image?: ImagePickerAsset | null; ingredients?: Ingredient[] | null }

/**
 * Uploads the new photos, and gives what to save. Null when one of them failed: a recipe is never saved without a
 * photo that the user picked.
 */
async function uploadPhotos(recipeId: string, { image, ingredients }: Photos, onError?: ErrorHandler) {
    const uploaded: string[] = []
    let failed = false

    const upload = async (photo: ImagePickerAsset) => {
        const url = (await storageClient.uploadRecipeImage(photo, recipeId, onError))?.large
        if (url) uploaded.push(url)
        else failed = true
        return url
    }

    const [banner, saved] = await Promise.all([
        image && upload(image),
        ingredients &&
            Promise.all(
                ingredients.map(async ({ image, ...ingredient }) =>
                    image ? { ...ingredient, url: await upload(image) } : ingredient
                )
            ),
    ])

    /** For when the recipe isn't saved after all. */
    const remove = () => deletePhotos(recipeId, uploaded)
    if (!failed) return { banner, ingredients: saved, remove }

    remove()
    return null
}

/** Nobody has to wait for this. */
function deletePhotos(recipeId: string, urls: string[]) {
    for (const url of urls) void storageClient.deleteRecipeImage(recipeId, { url })
}

/** Gives the new recipe, or null when it failed: then the user sees why, unless `onError` does something else. */
export async function createRecipe({ image, ...recipe }: NewRecipe, onError?: ErrorHandler) {
    if (!recipe.title || !recipe.user) return null

    const id = uuid.v4()
    const photos = await uploadPhotos(id, { image, ingredients: recipe.ingredients }, onError)
    if (!photos) return null

    const banner = photos.banner ?? recipe.banner
    const created = await recipesClient.createRecipe(
        { ...recipe, id, banner, ingredients: photos.ingredients },
        onError
    )

    if (created) addRecipe(created)
    else photos.remove()
    return created
}

/** Gives the changed recipe, or null when it failed. `unusedPhotos` are the urls of photos to delete. */
export async function updateRecipe(
    { image, ...recipe }: ChangedRecipe,
    unusedPhotos: string[] = [],
    onError?: ErrorHandler
) {
    const photos = await uploadPhotos(recipe.id, { image, ingredients: recipe.ingredients }, onError)
    if (!photos) return null

    const body = { ...recipe, banner: photos.banner ?? recipe.banner, ingredients: photos.ingredients }
    const updated = await recipesClient.updateRecipe(recipe.id, body, onError)
    if (!updated) {
        photos.remove()
        return null
    }

    changeRecipe(updated)
    // Before this moment the recipe still used them.
    deletePhotos(recipe.id, unusedPhotos)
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
        if (stopWaiting()) useRecipesStore.getState().unhideRecipe(id)
    })
    return true
}

/** When it fails, the user sees why and the recipe comes back. */
async function deleteFromServer(id: string) {
    const deleted = await recipesClient.deleteRecipe(id)
    if (deleted) removeRecipe(id)
    useRecipesStore.getState().unhideRecipe(id)
    // Last, so a recipe never loses its photos when it can't be deleted.
    if (deleted) void storageClient.deleteRecipeStorage(id)
}
