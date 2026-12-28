import { Product, Products } from "@/features/shopping-list/types"

const product = { id: "a", name: "Milk", category: "dairy", user: "Anna" } as Product

const mockFirebase = {
    save: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    watch: jest.fn(),
    watchConnection: jest.fn(),
}
const mockGetCategory = jest.fn()
const mockUpload = jest.fn()
const mockPush = jest.fn()
const mockProblem = jest.fn()

jest.mock("@/features/shopping-list/firebase/database", () => ({ database: mockFirebase }))
jest.mock("@/features/categories/api", () => ({
    categoryClient: { getCategory: mockGetCategory, createCategory: jest.fn() },
}))
jest.mock("@/features/logs/api", () => ({ logsClient: { createLog: jest.fn() } }))
jest.mock("@/features/notifications/useNotifications", () => ({ pushNotification: mockPush }))
jest.mock("@/lib/imageStorage", () => ({
    storageClient: { uploadListImage: mockUpload, deleteListImage: jest.fn() },
}))
jest.mock("@/lib/toast", () => ({ showError: jest.fn(), showProblem: mockProblem }))
jest.mock("expo-file-system", () => ({
    File: class {
        exists = true
    },
}))

const settle = () => jest.advanceTimersByTimeAsync(0)

/** The module remembers what waits, so every test starts the app again. What the phone saved stays, unless cleared. */
async function openApp() {
    jest.resetModules()
    const sync: typeof import("@/features/shopping-list/sync/sync") = require("@/features/shopping-list/sync/sync")
    const { useProductsListStore } = require("@/features/shopping-list/useProductsListStore")

    await sync.startSync()
    await settle()
    const [onChange] = mockFirebase.watch.mock.lastCall as [(products: Products | null) => void]
    const [setConnected] = mockFirebase.watchConnection.mock.lastCall as [(isConnected: boolean) => void]
    return { ...sync, onChange, setConnected, list: () => Object.keys(useProductsListStore.getState().products ?? {}) }
}

beforeEach(async () => {
    jest.useFakeTimers()
    jest.clearAllMocks()
    await require("@react-native-async-storage/async-storage").clear()
    jest.spyOn(console, "warn").mockImplementation(() => {})
})

it("shows a change at once, and sends it when there is a connection", async () => {
    const app = await openApp()
    app.onChange(null)
    await app.submit("a", { kind: "add", product })

    expect(app.list()).toEqual(["a"])
    expect(mockFirebase.save).not.toHaveBeenCalled()

    app.setConnected(true)
    await settle()
    expect(mockFirebase.save).toHaveBeenCalledWith(product)
    expect(mockPush).toHaveBeenCalledWith("added")
})

it("still sends what waited when the app was closed", async () => {
    const before = await openApp()
    await before.submit("a", { kind: "add", product })
    await settle()

    const after = await openApp()
    expect(after.list()).toEqual(["a"])
    after.setConnected(true)
    await settle()
    expect(mockFirebase.save).toHaveBeenCalledTimes(1)
})

it("tries again after the connection was lost", async () => {
    const app = await openApp()
    mockFirebase.save.mockRejectedValueOnce(new Error("unavailable: auth/network-request-failed"))
    app.setConnected(true)
    await app.submit("a", { kind: "add", product })
    await settle()
    expect(app.list()).toEqual(["a"])
    expect(mockProblem).not.toHaveBeenCalled()

    await jest.advanceTimersByTimeAsync(15_000)
    expect(mockFirebase.save).toHaveBeenCalledTimes(2)
})

it("takes a change back when Firebase refuses it", async () => {
    const app = await openApp()
    app.onChange({})
    app.setConnected(true)
    mockFirebase.save.mockRejectedValueOnce(new Error("PERMISSION_DENIED"))
    await app.submit("a", { kind: "add", product })
    await settle()

    expect(app.list()).toEqual([])
    expect(mockProblem).toHaveBeenCalled()
})

it("uploads the photo and asks for the category before it sends a product", async () => {
    const app = await openApp()
    app.setConnected(true)
    mockUpload.mockResolvedValue({ large: "https://photo" })
    mockGetCategory.mockResolvedValue({ category: "fruit" })
    await app.submit("a", { kind: "add", product, photo: { uri: "file://photo" } as never, needsCategory: true })
    await settle()

    expect(mockFirebase.save).toHaveBeenCalledTimes(1)
    expect(mockFirebase.save).toHaveBeenCalledWith({ ...product, url: "https://photo", category: "fruit" })
})
