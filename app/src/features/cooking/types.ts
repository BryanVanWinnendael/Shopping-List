export type CookingRecipe = {
    title: string
    steps: string[]
    /** An ingredient has a name, a photo or both. */
    ingredients: { name?: string | null; url?: string | null }[]
}
