import AsyncStorage from "@react-native-async-storage/async-storage"
import { User } from "@/types"

const USER_KEY = "app_user"

/** Who uses this phone, or "None" before that is picked. */
export const getUser = async (): Promise<User> => (await AsyncStorage.getItem(USER_KEY)) || "None"
export const setUser = (user: User) => AsyncStorage.setItem(USER_KEY, user)
