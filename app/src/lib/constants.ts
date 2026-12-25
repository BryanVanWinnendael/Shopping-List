import { ADMIN_USERS, USERS } from "@env"
import Constants from "expo-constants"
import { User } from "@/types"

export const USERS_ARRAY = JSON.parse(USERS) as User[]
const ADMIN_USERS_ARRAY = JSON.parse(ADMIN_USERS) as User[]

export const isAdminUser = (user: User | null) => ADMIN_USERS_ARRAY.includes(user ?? "")

export const VERSION = Constants.expoConfig?.version ?? Constants.manifest2?.extra?.expoClient?.version ?? "Unknown"

/** How long typing has to stop before a search goes out. */
export const DEBOUNCE_TIME = 1000
