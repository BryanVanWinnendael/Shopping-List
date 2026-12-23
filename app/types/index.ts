import { USERS } from "@env"
import { Category } from "@/types/generated/models/category"

export type User = (typeof USERS)[number] | "None"

export type Theme = "light" | "dark" | "true dark"

export type CustomTheme = {
    id: `custom:${string}`
    name: string
    background: string
    /** Color of the cards; null follows the background. */
    surface: string | null
    accent: string
}

/** A built-in theme or one the user made. */
export type ThemeId = Theme | CustomTheme["id"]

export type AColorUse = {
    header: boolean
}

type UserColors = Record<string, string>

export type UserColorSettings = {
    enabled: boolean
    colors: UserColors
}

type ThemeVariant = {
    light: string
    dark: string
}

export type CategoriesColors = {
    [key in Category]: ThemeVariant
}

export type GatewayResponse<T> = {
    data: T
}
