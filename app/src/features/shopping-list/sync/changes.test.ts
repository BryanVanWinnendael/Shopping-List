import { applyChanges, Change, mergeChanges } from "@/features/shopping-list/sync/changes"
import { Product } from "@/features/shopping-list/types"

const product = (id: string, name = id) =>
    ({ id, name, type: "text", category: "other", user: "Anna", date: 0 }) as unknown as Product
const add = (id: string): Change => ({ kind: "add", product: product(id) })

describe("applyChanges", () => {
    it("keeps the same list when nothing waits", () => {
        const products = { a: product("a") }
        expect(applyChanges(products, {})).toBe(products)
    })

    it("knows nothing until there is a list or a new product", () => {
        expect(applyChanges(null, { a: { kind: "remove", name: "a" } })).toBeNull()
        expect(applyChanges(null, { a: add("a") })).toEqual({ a: product("a") })
    })

    it("puts a new product where Firebase will put it", () => {
        const list = applyChanges({ a: product("a"), c: product("c") }, { b: add("b") })
        expect(Object.keys(list!)).toEqual(["a", "b", "c"])
    })

    it("doesn't bring back what somebody else removed", () => {
        expect(applyChanges({}, { a: { kind: "update", name: "a", changes: { name: "b" } } })).toEqual({})
    })
})

describe("mergeChanges", () => {
    const update = (changes: Partial<Product>): Change => ({ kind: "update", name: "a", changes })
    const remove: Change = { kind: "remove", name: "a" }

    it("changes a product that wasn't sent yet", () => {
        const waiting = { ...add("a"), needsCategory: true } as Change
        expect(mergeChanges(waiting, update({ name: "b" }))).toMatchObject({
            kind: "add",
            product: { name: "b" },
            needsCategory: true,
        })
        expect(mergeChanges(waiting, update({ category: "bread" }))).toMatchObject({ needsCategory: false })
    })

    it("combines two updates", () => {
        const merged = mergeChanges(update({ name: "b" }), { ...update({ category: "bread" }), teach: true })
        expect(merged).toMatchObject({ changes: { name: "b", category: "bread" }, teach: true })
    })

    it("tells nobody about a product that came and went", () => {
        expect(mergeChanges(add("a"), remove)).toMatchObject({ kind: "remove", quiet: true })
        expect(mergeChanges(update({}), remove)).toBe(remove)
    })

    it("can't change what is removed, but can add it again", () => {
        expect(mergeChanges(remove, update({ name: "b" }))).toBe(remove)
        expect(mergeChanges(remove, add("a"))).toEqual(add("a"))
    })
})
