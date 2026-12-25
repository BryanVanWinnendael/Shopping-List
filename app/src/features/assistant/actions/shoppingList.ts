import uuid from "react-native-uuid"
import { createProduct, deleteProduct, updateCategory, updateProduct } from "@/features/shopping-list/firebase/products"
import { pushNotification } from "@/features/notifications/useNotifications"
import { useProductsListStore } from "@/features/shopping-list/useProductsListStore"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import { useSuggestionsStore } from "@/features/suggestions/useSuggestionsStore"
import { Product } from "@/features/shopping-list/types"
import { Category } from "@/types/generated/models/category"
import { scaleIngredientName } from "@/features/assistant/actions/amounts"
import { AiAction } from "@/features/assistant/actions/types"
import { CATEGORY_ORDER } from "@/features/categories/categoryOrder"

const toCategory = (category?: string | null): Category =>
    category && (CATEGORY_ORDER as string[]).includes(category) ? (category as Category) : "remaining"

const norm = (text: string | null | undefined) => (text ?? "").trim().toLowerCase().replace(/\.$/, "")

const listItems = () => Object.values(useProductsListStore.getState().products ?? {})

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`

/**
 * Finds list items by what the user called them: exact name first, then a
 * name that contains it ("apples" finds "5 apples"). Each item matches once.
 */
function matchItems(names: string[], items: Product[]) {
    const taken = new Set<string>()
    const found: Product[] = []
    const missing: string[] = []

    for (const raw of names) {
        const name = norm(raw)
        if (!name) continue
        const free = items.filter((item) => !taken.has(item.id))
        const hit =
            free.find((item) => norm(item.name) === name) ??
            free.find((item) => norm(item.name).includes(name)) ??
            free.find((item) => name.includes(norm(item.name)) && norm(item.name).length > 2)

        if (hit) {
            taken.add(hit.id)
            found.push(hit)
        } else {
            missing.push(raw)
        }
    }

    return { found, missing }
}

const CATEGORY_PARAM = {
    type: "string",
    description: `One of: ${CATEGORY_ORDER.join(", ")}. Leave it out to let the app pick one.`,
}

type AddArgs = {
    items?: { name?: string; category?: string }[]
    recipe?: { id?: string; title?: string } | null
    fromPersons?: number
    toPersons?: number
}

type AddResult = { added: string[]; failed: string[]; error?: string; products: Product[] }

export const addToShoppingList: AiAction<AddArgs, AddResult> = {
    name: "add_to_shopping_list",
    label: "Adding to your list",
    changesData: true,
    description:
        "Add products to the shopping list. Add new products exactly as the user names them, with their amount. When the items come from a recipe, pass that recipe (id and title) so they group under it. When the user gives the serving size the amounts are for and a different one to convert to, pass fromPersons and toPersons and every amount is scaled.",
    parameters: {
        type: "object",
        properties: {
            items: {
                type: "array",
                description: "Products to add.",
                items: {
                    type: "object",
                    properties: {
                        name: { type: "string", description: "Product name with its amount, e.g. '5 apples'." },
                        category: CATEGORY_PARAM,
                    },
                    required: ["name"],
                },
            },
            recipe: {
                type: "object",
                description: "The recipe these items come from, if any.",
                properties: { id: { type: "string" }, title: { type: "string" } },
            },
            fromPersons: { type: "number", description: "Serving size the amounts are for. Only when stated." },
            toPersons: { type: "number", description: "Serving size to convert to. Only with fromPersons." },
        },
        required: ["items"],
    },

    async run(args) {
        const user = useSettingsStore.getState().user
        if (!user) return { added: [], failed: [], products: [], error: "No user is set, so nothing was added." }

        const items = (args.items ?? []).filter((item) => item?.name?.trim())
        const recipe = args.recipe?.title ? { id: args.recipe.id ?? args.recipe.title, title: args.recipe.title } : null

        // Only scale when both serving sizes are given. A plain "add 5 apples" stays "5 apples".
        const { fromPersons: from, toPersons: to } = args
        const factor = typeof from === "number" && typeof to === "number" && from > 0 && to > 0 ? to / from : null

        const added: string[] = []
        const failed: string[] = []
        const products: Product[] = []

        for (const item of items) {
            const raw = item.name!.trim().replace(/\.$/, "")
            const name = factor !== null ? scaleIngredientName(raw, factor) : raw
            const product: Product = {
                id: uuid.v4() as string,
                name,
                type: "text",
                user,
                date: Date.now(),
                category: toCategory(item.category),
                recipe,
            }

            if (await createProduct(product)) {
                added.push(name)
                products.push(product)
                // Ingredients of a recipe say nothing about what the user usually buys.
                if (!recipe) useSuggestionsStore.getState().learnProduct(name)
            } else {
                failed.push(name)
            }
        }

        if (added.length) void pushNotification("added")

        return { added, failed, products }
    },

    receipt: ({ added, failed, error, products }) => {
        if (error) return { ok: false, text: error }
        if (!added.length && !failed.length) return null
        const text = added.length === 1 ? `Added ${added[0]}` : `Added ${plural(added.length, "item")} to your list`
        return {
            ok: failed.length === 0,
            text: failed.length ? `${text} · ${failed.length} failed` : text,
            undo: products.length ? () => Promise.all(products.map(deleteProduct)).then(() => {}) : undefined,
        }
    },
}

type RemoveArgs = { names?: string[]; recipeTitle?: string; everything?: boolean; confirmed?: boolean }
type RemoveResult = { removed: string[]; notFound: string[]; error?: string; products: Product[] }

/** Above this many items the assistant must have asked first. */
const CONFIRM_ABOVE = 8

export const removeFromShoppingList: AiAction<RemoveArgs, RemoveResult> = {
    name: "remove_from_shopping_list",
    label: "Removing from your list",
    changesData: true,
    description: `Remove items from the shopping list: by name ('the apples', 'milk'), every item added for a recipe (recipeTitle), or everything (everything: true, e.g. 'I'm done shopping'). Removing more than ${CONFIRM_ABOVE} items or everything needs the user's OK first: ask, and only after they agree call again with confirmed: true.`,
    parameters: {
        type: "object",
        properties: {
            names: { type: "array", items: { type: "string" }, description: "Names of the items to remove." },
            recipeTitle: { type: "string", description: "Remove every item that was added for this recipe." },
            everything: { type: "boolean", description: "Clear the whole list." },
            confirmed: { type: "boolean", description: "True only after the user agreed to a big removal." },
        },
    },

    async run(args) {
        const items = listItems()
        let found: Product[] = []
        let notFound: string[] = []

        if (args.everything) {
            found = items
        } else {
            if (args.recipeTitle) {
                const title = norm(args.recipeTitle)
                const forRecipe = items.filter((item) => item.recipe && norm(item.recipe.title).includes(title))
                if (!forRecipe.length) notFound.push(`items for ${args.recipeTitle}`)
                found.push(...forRecipe)
            }
            if (args.names?.length) {
                const matched = matchItems(
                    args.names,
                    items.filter((item) => !found.includes(item))
                )
                found.push(...matched.found)
                notFound.push(...matched.missing)
            }
        }

        if (!found.length) {
            return { removed: [], notFound, products: [], error: "Nothing on the list matched." }
        }
        if ((args.everything || found.length > CONFIRM_ABOVE) && !args.confirmed) {
            return {
                removed: [],
                notFound,
                products: [],
                error: `This would remove ${found.length} items. Ask the user to confirm, then call again with confirmed: true.`,
            }
        }

        const results = await Promise.all(found.map(deleteProduct))
        const removed = found.filter((_, index) => results[index])
        if (!removed.length) return { removed: [], notFound, products: [], error: "Removing it failed." }
        void pushNotification("removed")

        return { removed: removed.map((item) => item.name), notFound, products: removed }
    },

    receipt: ({ removed, products }) => {
        // Nothing removed (no match, or waiting for the user's OK): the reply says why.
        if (!removed.length) return null
        return {
            ok: true,
            text: removed.length === 1 ? `Removed ${removed[0]}` : `Removed ${plural(removed.length, "item")}`,
            undo: () => Promise.all(products.map(createProduct)).then(() => {}),
        }
    },
}

type UpdateArgs = { name?: string; newName?: string; category?: string }
type UpdateResult = { updated?: string; error?: string; before?: Product }

export const updateListItem: AiAction<UpdateArgs, UpdateResult> = {
    name: "update_list_item",
    label: "Updating your list",
    changesData: true,
    description:
        "Change one item on the shopping list: rename it or change its amount ('make it 6 apples' -> newName '6 apples'), or move it to another category. Moving categories also teaches the app for next time.",
    parameters: {
        type: "object",
        properties: {
            name: { type: "string", description: "The item as it's on the list now." },
            newName: { type: "string", description: "New name, including the amount." },
            category: CATEGORY_PARAM,
        },
        required: ["name"],
    },

    async run(args) {
        const { found } = matchItems([args.name ?? ""], listItems())
        const item = found[0]
        if (!item) return { error: `"${args.name}" is not on the list.` }

        const newName = args.newName?.trim().replace(/\.$/, "")
        const category =
            args.category && (CATEGORY_ORDER as string[]).includes(args.category) ? (args.category as Category) : null
        if (!newName && !category) return { error: "Nothing to change: pass newName or a valid category." }

        if (category && category !== item.category && !(await updateCategory(item, category))) {
            return { error: "Changing the category failed." }
        }
        if (newName && newName !== item.name) {
            const renamed = { ...item, name: newName, category: category ?? item.category }
            if (!(await updateProduct(renamed))) return { error: "Changing the name failed." }
        }

        return { updated: newName ?? item.name, before: item }
    },

    receipt: ({ updated, before }) =>
        updated && before
            ? {
                  ok: true,
                  text: before.name === updated ? `Moved ${updated}` : `Changed ${before.name} → ${updated}`,
                  undo: () => updateProduct(before).then(() => {}),
              }
            : null,
}
