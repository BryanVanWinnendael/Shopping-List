import AsyncStorage from "@react-native-async-storage/async-storage"

/** Reads what `saveJson` stored on this phone. Gives the fallback when there is nothing, or when it is damaged. */
export async function readJson<Value>(key: string, fallback: Value): Promise<Value> {
    try {
        const stored = await AsyncStorage.getItem(key)
        return stored ? ((JSON.parse(stored) as Value | null) ?? fallback) : fallback
    } catch (error) {
        if (__DEV__) console.warn(`Couldn't read ${key} on this phone`, error)
        return fallback
    }
}

export const saveJson = (key: string, value: unknown) => AsyncStorage.setItem(key, JSON.stringify(value))
