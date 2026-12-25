import {
    API_KEY_DEV,
    APP_ID_DEV,
    AUTH_DOMAIN_DEV,
    DATABASE_URL_DEV,
    MESSAGING_SENDER_ID_DEV,
    PROJECT_ID_DEV,
    STORAGE_BUCKET_DEV,
} from "@env"
import { initializeApp } from "firebase/app"
import { getDatabase, onValue, ref, runTransaction, set } from "firebase/database"
import { ProductsDatabase } from "@/features/shopping-list/firebase/types"

// The JavaScript SDK, because Expo Go doesn't have the native one.
const app = initializeApp({
    apiKey: API_KEY_DEV,
    authDomain: AUTH_DOMAIN_DEV,
    projectId: PROJECT_ID_DEV,
    storageBucket: STORAGE_BUCKET_DEV,
    messagingSenderId: MESSAGING_SENDER_ID_DEV,
    appId: APP_ID_DEV,
    databaseURL: DATABASE_URL_DEV,
})
const db = getDatabase(app)

export const database: ProductsDatabase = {
    save: (product) => set(ref(db, `products/${product.id}`), product),

    update: async (id, changes) => {
        await runTransaction(ref(db, `products/${id}`), (current) => current && { ...current, ...changes })
    },

    remove: (id) => set(ref(db, `products/${id}`), null),

    watch: async (onChange, onError) => {
        onValue(ref(db, "products"), (snapshot) => onChange(snapshot.val()), onError)
    },

    watchConnection: (onChange) => {
        onValue(ref(db, ".info/connected"), (snapshot) => onChange(snapshot.val() === true))
    },
}
