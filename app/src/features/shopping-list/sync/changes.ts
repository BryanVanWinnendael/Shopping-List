import { ImagePickerAsset } from "expo-image-picker"
import { Product, Products } from "@/features/shopping-list/types"

// What the user changed on the list, but Firebase doesn't have yet. Nothing here talks to the network.

type AddChange = {
    kind: "add"
    product: Product
    /** A photo on this phone that still has to be uploaded. Until then, the url of the product is that file. */
    photo?: ImagePickerAsset | null
    /** The model wasn't asked for the category yet. */
    needsCategory?: boolean
}
type UpdateChange = { kind: "update"; changes: Partial<Product>; name: string }
type RemoveChange = { kind: "remove"; name: string }

export type Change = (AddChange | UpdateChange | RemoveChange) & {
    /** Teaches the model the category of this product. */
    teach?: boolean
    /** The others don't get a notification. */
    quiet?: boolean
}

/** One change for each product, by its id. */
export type Changes = Record<string, Change>

/** The list as the user should see it. Null while nothing is known yet. */
export function applyChanges(products: Products | null, changes: Changes): Products | null {
    const waiting = Object.entries(changes)
    if (!waiting.length) return products

    const result = { ...products }
    const isNew = waiting.some(([id, { kind }]) => kind === "add" && !result[id])
    for (const [id, change] of waiting) {
        if (change.kind === "add") result[id] = change.product
        else if (change.kind === "remove") delete result[id]
        // Somebody else may have removed it in the meantime.
        else if (result[id]) result[id] = { ...result[id], ...change.changes }
    }
    if (!products && !Object.keys(result).length) return null
    // Firebase sorts by id. In the same order, nothing jumps when a new product arrives there.
    return isNew ? Object.fromEntries(Object.entries(result).sort(([a], [b]) => (a < b ? -1 : 1))) : result
}

/** Two changes of the same product as one. */
export function mergeChanges(waiting: Change | undefined, next: Change): Change {
    if (!waiting) return next
    // Nobody else saw it yet, so nobody has to know that it is gone.
    if (next.kind === "remove") return waiting.kind === "add" ? { ...next, quiet: true } : next
    if (next.kind === "add") return next
    // It is gone, so there is nothing to change.
    if (waiting.kind === "remove") return waiting

    const teach = waiting.teach || next.teach
    if (waiting.kind === "update") {
        return { ...next, changes: { ...waiting.changes, ...next.changes }, teach }
    }
    return {
        ...waiting,
        product: { ...waiting.product, ...next.changes },
        needsCategory: waiting.needsCategory && !next.changes.category,
        teach,
    }
}
