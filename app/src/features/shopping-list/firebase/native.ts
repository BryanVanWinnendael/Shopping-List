import auth from "@react-native-firebase/auth"
import firebaseDatabase from "@react-native-firebase/database"
import { logsClient } from "@/features/logs/api"
import { ProductsDatabase } from "@/features/shopping-list/firebase/types"

const ensureAuth = async () => {
    if (auth().currentUser) return

    try {
        await auth().signInAnonymously()
    } catch (error) {
        await logsClient.createLog(`Authentication error: ${error}`, "GET", true)
    }
}

export const database: ProductsDatabase = {
    save: async (product) => {
        await ensureAuth()
        await firebaseDatabase().ref(`products/${product.id}`).set(product)
    },

    update: async (id, changes) => {
        await ensureAuth()
        await firebaseDatabase()
            .ref(`products/${id}`)
            .transaction((current) => current && { ...current, ...changes })
    },

    remove: async (id) => {
        await ensureAuth()
        await firebaseDatabase().ref(`products/${id}`).remove()
    },

    watch: async (onChange, onError) => {
        await ensureAuth()
        firebaseDatabase()
            .ref("products")
            .on("value", (snapshot) => onChange(snapshot.val()), onError)
    },

    watchConnection: (onChange) => {
        firebaseDatabase()
            .ref(".info/connected")
            .on("value", (snapshot) => onChange(snapshot.val() === true))
    },
}
