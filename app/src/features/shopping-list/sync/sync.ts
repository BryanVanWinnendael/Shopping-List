import { AppState } from "react-native"
import { File } from "expo-file-system"
import { ImagePickerAsset } from "expo-image-picker"
import { categoryClient } from "@/features/categories/api"
import { sortProductsByCategory } from "@/features/categories/categoryOrder"
import { logsClient } from "@/features/logs/api"
import { pushNotification } from "@/features/notifications/useNotifications"
import { database } from "@/features/shopping-list/firebase/database"
import { applyChanges, Change, Changes, mergeChanges } from "@/features/shopping-list/sync/changes"
import { Products } from "@/features/shopping-list/types"
import { useProductsListStore } from "@/features/shopping-list/useProductsListStore"
import { readJson, saveJson } from "@/lib/deviceStorage"
import { AppErrorCode } from "@/lib/errors"
import { storageClient } from "@/lib/imageStorage"
import { showError, showProblem } from "@/lib/toast"

// The list also works without internet. Every change shows at once and waits on this phone until Firebase has it, also
// when the app is closed in the meantime. The last known list is kept on the phone as well.

const KEY = `shopping-list-${__DEV__ ? "dev" : "prod"}`
const PRODUCTS_KEY = `${KEY}-products`
const CHANGES_KEY = `${KEY}-changes`
const PHOTOS_KEY = `${KEY}-photos`

const RETRY_MS = 15_000
/** Connecting takes a moment, and nobody has to know about that. */
const OFFLINE_AFTER_MS = 4_000
/** A removed product can come back with "Undo", so its photo stays for a while. */
const KEEP_PHOTO_MS = 10 * 60_000
const TRY_AGAIN = "Something went wrong with the list. Try again in a moment."

/** Uploading a photo again can help after these. After any other error it can't. */
const TEMPORARY: AppErrorCode[] = ["offline", "timeout", "unavailable", "internal", "rate_limited"]

/** Firebase gives up on some changes when the connection drops. */
const CONNECTION_LOST = /disconnect|network|unavailable/i

type OldPhoto = { id: string; url: string; removeAt: number }

/** As Firebase knows it. */
let products: Products | null = null
let changes: Changes = {}
let oldPhotos: OldPhoto[] = []
let connected = false
/** Of products that were removed before their photo was uploaded, for when they come back. */
const unsentPhotos = new Map<string, ImagePickerAsset>()

const show = () => {
    const list = applyChanges(products, changes)
    if (list) useProductsListStore.getState().setProducts(sortProductsByCategory(list))
}

const saveChanges = () => void saveJson(CHANGES_KEY, changes)
const savePhotos = () => void saveJson(PHOTOS_KEY, oldPhotos)

// ---- Starting

let loading: Promise<void> | undefined

/** Brings back what this phone remembers. Only the first call does something. */
const load = () =>
    (loading ??= (async () => {
        try {
            products = await readJson<Products | null>(PRODUCTS_KEY, null)
            changes = await readJson<Changes>(CHANGES_KEY, {})
            oldPhotos = await readJson<OldPhoto[]>(PHOTOS_KEY, [])
        } catch (error) {
            if (__DEV__) console.warn("Couldn't read the list on this phone", error)
        }
        show()
    })())

let started = false

/** Shows the list and keeps it up to date. Only the first call does something. */
export async function startSync() {
    if (started) return
    started = true

    await load()
    database.watchConnection(setConnected)
    // The connection drops while the app is away: give it time to come back.
    AppState.addEventListener("change", (state) => {
        if (state === "active" && !connected) showOfflineSoon()
    })
    void watch()
}

let isLogged = false
let isErrorShown = false

async function watch() {
    await database.watch(
        (latest) => {
            isErrorShown = false
            products = latest ?? {}
            void saveJson(PRODUCTS_KEY, products)
            show()

            // Log the initial load only, not a request for every change on every device.
            if (isLogged) return
            isLogged = true
            void logsClient.createLog("Get product list", "GET")
        },
        (error) => {
            // Firebase stops watching after an error.
            setTimeout(watch, RETRY_MS)
            if (isErrorShown) return
            isErrorShown = true
            showProblem("Couldn't load the list", TRY_AGAIN)
            void logsClient.createLog(`Error: get product list ${error.message}`, "GET", true)
        }
    )
}

let offlineTimer: ReturnType<typeof setTimeout> | undefined

const showOfflineSoon = () => {
    clearTimeout(offlineTimer)
    offlineTimer = setTimeout(() => useProductsListStore.setState({ isOffline: true }), OFFLINE_AFTER_MS)
}

function setConnected(isConnected: boolean) {
    connected = isConnected
    if (!isConnected) return showOfflineSoon()

    clearTimeout(offlineTimer)
    useProductsListStore.setState({ isOffline: false })
    sendAll()
}

// ---- Changing

export const isConnected = () => connected

/** Shows the change at once, and sends it as soon as that is possible. */
export async function submit(id: string, next: Change) {
    await load()

    const waiting = changes[id]
    if (next.kind === "remove" && waiting?.kind === "add" && waiting.photo) unsentPhotos.set(id, waiting.photo)
    if (next.kind === "add" && !next.photo) next = { ...next, photo: unsentPhotos.get(id) }

    const removed = applyChanges(products, changes)?.[id]
    changes = { ...changes, [id]: mergeChanges(waiting, next) }
    if (next.kind === "remove" && removed?.type === "image" && removed.url?.startsWith("http")) {
        oldPhotos = [...oldPhotos, { id, url: removed.url, removeAt: Date.now() + KEEP_PHOTO_MS }]
        savePhotos()
    }
    // It is back, and so its photo stays.
    if (next.kind === "add" && oldPhotos.some((photo) => photo.id === id)) {
        oldPhotos = oldPhotos.filter((photo) => photo.id !== id)
        savePhotos()
    }

    saveChanges()
    show()
    void send(id)
}

// ---- Sending

let retryTimer: ReturnType<typeof setTimeout> | undefined

const retrySoon = () => {
    clearTimeout(retryTimer)
    retryTimer = setTimeout(sendAll, RETRY_MS)
}

function sendAll() {
    for (const id of Object.keys(changes)) void send(id)
    void removeOldPhotos()
}

const sending = new Set<string>()

/** Sends what waits for this product, one change after the other. */
async function send(id: string) {
    if (sending.has(id)) return
    sending.add(id)

    while (connected && changes[id]) {
        const change = changes[id]
        const ready = await prepare(id, change)
        if (ready === "later") {
            retrySoon()
            break
        }

        // Changed while it was being prepared or sent: then the new change has to go too.
        const finish = (next?: Change) => {
            if (changes[id] !== change) return
            const { [id]: _, ...others } = changes
            changes = next ? { ...others, [id]: next } : others
            saveChanges()
            show()
        }

        if (ready === "refused") finish()
        else if (ready !== change) finish(ready)
        else {
            const result = await write(id, change)
            if (result === "later") {
                retrySoon()
                break
            }
            finish()
            if (result === "sent") afterwards(id, change)
        }
    }

    sending.delete(id)
}

/** The phone clears old photos when it runs out of space. */
const exists = ({ uri }: ImagePickerAsset) => {
    try {
        return new File(uri).exists
    } catch {
        // Can't tell, so just try.
        return true
    }
}

/** Uploads the photo and asks for the category, for a product that was added without them. */
async function prepare(id: string, change: Change): Promise<Change | "later" | "refused"> {
    if (change.kind !== "add") return change

    if (change.photo) {
        if (!exists(change.photo)) {
            showProblem("Couldn't add the photo", "It isn't on this phone anymore.")
            return "refused"
        }

        let error: AppErrorCode = "internal"
        const uploaded = await storageClient.uploadListImage(change.photo, id, (code) => (error = code))
        if (uploaded) return { ...change, photo: null, product: { ...change.product, url: uploaded.large } }
        if (TEMPORARY.includes(error)) return "later"

        showError("Couldn't add the photo", error)
        return "refused"
    }

    if (change.needsCategory) {
        const predicted = await categoryClient.getCategory(change.product.name)
        const category = predicted?.category ?? change.product.category
        return { ...change, needsCategory: false, product: { ...change.product, category } }
    }

    return change
}

const ACTIONS = { add: "POST", update: "PUT", remove: "DELETE" } as const
const FAILURES = { add: "Couldn't add", update: "Couldn't change", remove: "Couldn't remove" } as const

const nameOf = (change: Change) => (change.kind === "add" ? change.product.name : change.name) || "the photo"

const describe = (id: string, change: Change) => {
    if (change.kind === "add") return `${JSON.stringify(change.product)} added to list by ${change.product.user}`
    if (change.kind === "update") return `Update product ${id} (${change.name}) with ${JSON.stringify(change.changes)}`
    return `Product ${id} (${change.name}) deleted`
}

/** Waits until Firebase has it, or refuses it. */
async function write(id: string, change: Change): Promise<"sent" | "later" | "refused"> {
    try {
        if (change.kind === "add") await database.save(change.product)
        else if (change.kind === "update") await database.update(id, change.changes)
        else await database.remove(id)
    } catch (error) {
        if (!connected || CONNECTION_LOST.test(String(error))) return "later"

        if (__DEV__) console.warn(`Firebase refused: ${describe(id, change)}`, error)
        showProblem(`${FAILURES[change.kind]} ${nameOf(change)}`, TRY_AGAIN)
        void logsClient.createLog(`Error: ${describe(id, change)} ${error}`, ACTIONS[change.kind], true)
        return "refused"
    }

    void logsClient.createLog(describe(id, change), ACTIONS[change.kind])
    return "sent"
}

/** What the server has to know about a change that is on the list. */
function afterwards(id: string, change: Change) {
    const category =
        change.kind === "add" ? change.product.category : change.kind === "update" && change.changes.category
    if (change.teach && category) {
        const product = (change.kind === "update" && change.changes.name) || nameOf(change)
        void categoryClient.createCategory({ product, category })
    }

    if (change.quiet || change.kind === "update") return
    void pushNotification(change.kind === "add" ? "added" : "removed")
}

let isRemovingPhotos = false

async function removeOldPhotos() {
    if (isRemovingPhotos) return
    isRemovingPhotos = true

    for (const photo of oldPhotos.filter(({ removeAt }) => removeAt <= Date.now())) {
        // Put back on the list in the meantime.
        if (!oldPhotos.includes(photo)) continue

        let error: AppErrorCode | undefined
        await storageClient.deleteListImage(photo.id, { url: photo.url }, (code) => (error = code))
        if (error && TEMPORARY.includes(error)) continue

        oldPhotos = oldPhotos.filter((other) => other !== photo)
        savePhotos()
    }

    isRemovingPhotos = false
}
