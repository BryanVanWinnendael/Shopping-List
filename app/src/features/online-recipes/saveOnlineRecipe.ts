import { createRecipe } from "@/features/recipes/recipeActions"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import { showProblem } from "@/lib/toast"
import { OnlineRecipeDetails } from "@/types/generated/models/online_recipe_details"

/** An online recipe as a new one of the user's own. */
export const toNewRecipe = ({
    title,
    image,
    source,
    instructions,
    ingredients,
    persons,
    time,
}: OnlineRecipeDetails) => ({
    title,
    banner: image,
    source,
    public: true,
    instructions,
    ingredients: (ingredients ?? []).map((product) => ({ product, type: "string" })),
    persons,
    time,
    isSaved: true,
})

/** Gives the saved recipe, or null when it failed. Then the user sees why. */
export async function saveOnlineRecipe(recipe: OnlineRecipeDetails) {
    const { user } = useSettingsStore.getState()
    if (!user) {
        showProblem("Couldn't save the recipe", "Choose who you are first.")
        return null
    }
    return createRecipe({ ...toNewRecipe(recipe), user })
}
