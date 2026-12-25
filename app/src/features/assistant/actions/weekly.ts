import { categoryClient } from "@/features/categories/api"
import { weeklyClient } from "@/features/weekly/api"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import { useWeeklyStore } from "@/features/weekly/useWeeklyStore"
import { WeeklyProduct } from "@/types/generated/models/weekly_product"
import { AiAction } from "@/features/assistant/actions/types"

const norm = (text: string | null | undefined) => (text ?? "").trim().toLowerCase().replace(/\.$/, "")

let requested = false

/** The weekly list, loaded once if no screen has loaded it yet. */
export async function ensureWeeklyLoaded() {
    const user = useSettingsStore.getState().user
    if (requested || !user || useWeeklyStore.getState().weeklyProducts.length) return
    requested = true
    const response = await weeklyClient.getWeeklyProductsByUser(user)
    if (response) useWeeklyStore.getState().setWeeklyProducts(response)
    else requested = false
}

const plural = (count: number) => `${count} item${count === 1 ? "" : "s"}`

async function createWeekly(names: string[]) {
    const user = useSettingsStore.getState().user
    if (!user) return []
    const created: WeeklyProduct[] = []

    for (const name of names) {
        const product = name.trim().replace(/\.$/, "")
        if (!product) continue
        const category = (await categoryClient.getCategory(product))?.category ?? "remaining"
        const response = await weeklyClient.createWeeklyProduct({ product, user, category })
        if (response) created.push(response)
    }

    const { weeklyProducts, setWeeklyProducts } = useWeeklyStore.getState()
    setWeeklyProducts([...weeklyProducts, ...created])
    return created
}

async function deleteWeekly(items: WeeklyProduct[]) {
    const gone = new Set<string>()
    for (const item of items) {
        const response = await weeklyClient.deleteWeeklyProduct(item.id)
        if (response) gone.add(item.id)
    }
    const { weeklyProducts, setWeeklyProducts } = useWeeklyStore.getState()
    setWeeklyProducts(weeklyProducts.filter((item) => !gone.has(item.id)))
    return items.filter((item) => gone.has(item.id))
}

type AddResult = { added: string[]; created: WeeklyProduct[] }

export const addWeeklyProducts: AiAction<{ products?: string[] }, AddResult> = {
    name: "add_weekly_products",
    label: "Updating your weekly list",
    changesData: true,
    description:
        "Add products to the weekly list: things that go on the shopping list automatically every week ('add milk every week').",
    parameters: {
        type: "object",
        properties: { products: { type: "array", items: { type: "string" }, description: "Products to repeat." } },
        required: ["products"],
    },
    async run({ products }) {
        const created = await createWeekly(products ?? [])
        return { added: created.map((item) => item.product), created }
    },
    receipt: ({ added, created }) =>
        added.length
            ? {
                  ok: true,
                  text:
                      added.length === 1
                          ? `${added[0]} now repeats weekly`
                          : `${plural(added.length)} now repeat weekly`,
                  undo: () => deleteWeekly(created).then(() => {}),
              }
            : { ok: false, text: "Couldn't add to the weekly list" },
}

type RemoveResult = { removed: string[]; notFound: string[]; items: WeeklyProduct[] }

export const removeWeeklyProducts: AiAction<{ products?: string[] }, RemoveResult> = {
    name: "remove_weekly_products",
    label: "Updating your weekly list",
    changesData: true,
    description: "Stop repeating products on the weekly list.",
    parameters: {
        type: "object",
        properties: { products: { type: "array", items: { type: "string" }, description: "Products to stop." } },
        required: ["products"],
    },
    async run({ products }) {
        await ensureWeeklyLoaded()
        const all = useWeeklyStore.getState().weeklyProducts
        const found: WeeklyProduct[] = []
        const notFound: string[] = []

        for (const name of products ?? []) {
            const hit =
                all.find((item) => norm(item.product) === norm(name)) ??
                all.find((item) => norm(item.product).includes(norm(name)))
            if (hit && !found.includes(hit)) found.push(hit)
            else if (!hit) notFound.push(name)
        }

        const removed = await deleteWeekly(found)
        return { removed: removed.map((item) => item.product), notFound, items: removed }
    },
    receipt: ({ removed, items }) =>
        removed.length
            ? {
                  ok: true,
                  text:
                      removed.length === 1
                          ? `${removed[0]} no longer repeats`
                          : `${plural(removed.length)} no longer repeat`,
                  undo: () => createWeekly(items.map((item) => item.product)).then(() => {}),
              }
            : null,
}
