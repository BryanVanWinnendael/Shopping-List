import { createRecipe } from "@/features/recipes/recipeActions"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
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

/** Gives the saved recipe, or null when it failed. */
export async function saveOnlineRecipe(recipe: OnlineRecipeDetails) {
    const { user } = useSettingsStore.getState()
    return user ? createRecipe({ ...toNewRecipe(recipe), user }) : null
}
