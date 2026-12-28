import Constants from "expo-constants"
import { env } from "@/lib/env"
import { User } from "@/types"

export const USERS_ARRAY: User[] = env.users

export const isAdminUser = (user: User | null) => env.adminUsers.includes(user ?? "")

export const VERSION = Constants.expoConfig?.version ?? Constants.manifest2?.extra?.expoClient?.version ?? "Unknown"

/** How long typing has to stop before a search goes out. */
export const DEBOUNCE_TIME = 400
