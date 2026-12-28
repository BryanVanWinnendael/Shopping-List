import AsyncStorage from "@react-native-async-storage/async-storage"
import { initializeApp } from "firebase/app"
// @ts-expect-error The types are those for the web, which doesn't have getReactNativePersistence.
import { getReactNativePersistence, initializeAuth, signInAnonymously } from "firebase/auth"
import { getDatabase, onValue, ref, runTransaction, set } from "firebase/database"
import { logsClient } from "@/features/logs/api"
import { Product, Products } from "@/features/shopping-list/types"
import { env } from "@/lib/env"

const app = initializeApp(env.firebase)
const auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) })
const db = getDatabase(app)

const productRef = (id: string) => ref(db, `products/${id}`)

/** Signing in later can help after these. */
const TEMPORARY = ["auth/network-request-failed", "auth/too-many-requests", "auth/internal-error"]

let signingIn: Promise<void> | undefined

/** The database only lets in who is signed in. The phone remembers it, so this happens once. */
const signIn = () =>
    (signingIn ??= (async () => {
        await auth.authStateReady()
        if (!auth.currentUser) await signInAnonymously(auth)
    })().catch((error) => {
        signingIn = undefined
        // Not sent yet, so what waits for this is tried again.
        if (TEMPORARY.includes(error?.code)) throw new Error(`unavailable: ${error.code}`)
        // A database for development can do without. Any other refuses what comes next, and that is shown.
        void logsClient.createLog(`Authentication error: ${error}`, "GET", true)
    }))

/** The shopping list in Firebase. A change is done when the server has it: without a connection that can take long. */
export const database = {
    save: async (product: Product) => {
        await signIn()
        await set(productRef(product.id), product)
    },

    /** Does nothing when somebody else has removed the product. */
    update: async (id: string, changes: Partial<Product>) => {
        await signIn()
        await runTransaction(productRef(id), (current) => current && { ...current, ...changes })
    },

    remove: async (id: string) => {
        await signIn()
        await set(productRef(id), null)
    },

    /** Calls back with the whole list, now and after every change on any phone. Null is an empty list. */
    watch: async (onChange: (products: Products | null) => void, onError: (error: Error) => void) => {
        try {
            await signIn()
        } catch (error) {
            return onError(error as Error)
        }
        onValue(ref(db, "products"), (snapshot) => onChange(snapshot.val()), onError)
    },

    watchConnection: (onChange: (isConnected: boolean) => void) => {
        onValue(ref(db, ".info/connected"), (snapshot) => onChange(snapshot.val() === true))
    },
}
