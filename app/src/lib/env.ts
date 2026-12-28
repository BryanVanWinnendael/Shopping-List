import Constants from "expo-constants"
import type { FirebaseOptions } from "firebase/app"

/** The settings of the app, which app.config.js reads from `.env`. Everyone can read them in the app: no secrets. */
export type Env = {
    apiGateway: string
    apiKey: string
    users: string[]
    adminUsers: string[]
    firebase: FirebaseOptions
}

export const env = Constants.expoConfig?.extra as Env
