import { RecipeCardData } from "@/features/assistant/actions"

/** Runs an assistant action from a card button; resolves true when it worked. */
export type CardActionRunner = (name: string, args: Record<string, unknown>) => Promise<boolean>

export const openArgs = (recipe: Pick<RecipeCardData, "recipeId" | "url">) =>
    recipe.recipeId
        ? { screen: "recipe", recipeId: recipe.recipeId }
        : recipe.url
          ? { screen: "online-recipe", url: recipe.url }
          : null
