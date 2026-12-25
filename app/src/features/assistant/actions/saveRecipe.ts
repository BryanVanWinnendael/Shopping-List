import uuid from "react-native-uuid"
import { recipesClient } from "@/features/recipes/api"
import { useRecipesStore } from "@/features/recipes/useRecipesStore"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import { CreateRecipeRequest } from "@/types/generated/contracts/recipes"

/** Saves a recipe for the user and puts it in the recipe list (which scrolls to it). */
export async function saveRecipe(request: Omit<CreateRecipeRequest, "id" | "user">) {
    const user = useSettingsStore.getState().user
    if (!user) return null
    const response = await recipesClient.createRecipe({ ...request, id: uuid.v4() as string, user })
    if (response) useRecipesStore.getState().addRecipe(response)
    return response
}

export async function deleteSavedRecipe(id: string) {
    const response = await recipesClient.deleteRecipe(id)
    if (response) useRecipesStore.getState().deleteRecipe(id)
}
