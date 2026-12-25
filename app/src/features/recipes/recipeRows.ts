import { Ingredient } from "@/features/recipes/types"

// "- flour", "• flour", "1. Mix", "2) Bake"
const BULLET = /^(?:[-–—*•·▢☐]\s*|\d+[.)]\s+)/
// "Step 1: Mix", "Stap 2. Bake", or a line with only "Step 3"
const STEP_HEADING = /^(?:step|stap)\s*\d+\s*(?:[:.)–-]\s*|$)/i

/** Turns a pasted list into one entry per line, without its bullets or numbers. */
export function splitPastedLines(text: string) {
    return text
        .split(/\r?\n/)
        .map((line) => line.trim().replace(STEP_HEADING, "").replace(BULLET, "").trim())
        .filter(Boolean)
}

export const isBlankIngredient = ({ product, url, image }: Ingredient) => !product?.trim() && !url && !image

/** Rows left empty in the form are not saved. */
export const cleanIngredients = (ingredients: Ingredient[]) =>
    ingredients
        .filter((ingredient) => !isBlankIngredient(ingredient))
        .map((ingredient) => ({ ...ingredient, product: ingredient.product?.trim() ?? "" }))

export const cleanInstructions = (instructions: string[]) => instructions.map((step) => step.trim()).filter(Boolean)
