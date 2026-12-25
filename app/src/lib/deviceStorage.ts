import AsyncStorage from "@react-native-async-storage/async-storage"

/** Reads what `saveJson` stored on this phone. */
export async function readJson<Value>(key: string, fallback: Value): Promise<Value> {
    const stored = await AsyncStorage.getItem(key)
    return stored ? (JSON.parse(stored) as Value) : fallback
}

export const saveJson = (key: string, value: unknown) => AsyncStorage.setItem(key, JSON.stringify(value))
