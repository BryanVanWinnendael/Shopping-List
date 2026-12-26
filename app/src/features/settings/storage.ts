import AsyncStorage from "@react-native-async-storage/async-storage"
import { readJson, saveJson } from "@/lib/deviceStorage"
import { AColorUse, CustomTheme, ThemeId, UserColorSettings } from "@/types"

// What the settings screen remembers on this phone. Changing a key or a format
// loses what people have picked.
const FONT_SIZE_KEY = "app_fontSize"
const THEME_KEY = "app_theme"
const CUSTOM_THEMES_KEY = "app_customThemes"
const ACOLOR_KEY = "app_acolor"
const ACOLORUSE_KEY = "app_acoloruse"
const USER_COLORS_KEY = "app_user_colors"
const SUGGESTIONS_KEY = "app_suggestions"

export const DEFAULT_ACOLORUSE: AColorUse = { header: false }
export const DEFAULT_USER_COLORS: UserColorSettings = { enabled: false, colors: {} }

export const getFontSize = () => AsyncStorage.getItem(FONT_SIZE_KEY)
export const setFontSize = (size: number) => AsyncStorage.setItem(FONT_SIZE_KEY, size.toString())

export const getTheme = () => AsyncStorage.getItem(THEME_KEY) as Promise<ThemeId | null>
export const setTheme = (theme: ThemeId) => AsyncStorage.setItem(THEME_KEY, theme)

// A color that isn't valid crashes an animated style, so those are left out when reading.
const HEX = /^#[0-9a-f]{6}$/i
const isColor = (value: unknown): value is string => typeof value === "string" && HEX.test(value)

const isCustomTheme = (value: Partial<CustomTheme> | null): value is CustomTheme =>
    !!value &&
    typeof value.id === "string" &&
    value.id.startsWith("custom:") &&
    typeof value.name === "string" &&
    isColor(value.background) &&
    isColor(value.accent) &&
    (value.surface === null || isColor(value.surface))

export const getCustomThemes = async (): Promise<CustomTheme[]> => {
    const stored = await readJson<unknown>(CUSTOM_THEMES_KEY, [])
    return Array.isArray(stored) ? stored.filter(isCustomTheme) : []
}
export const setCustomThemes = (themes: CustomTheme[]) => saveJson(CUSTOM_THEMES_KEY, themes)

export const getAColor = async () => {
    const stored = await AsyncStorage.getItem(ACOLOR_KEY)
    return isColor(stored) ? stored : null
}
export const setAColor = (color: string) => AsyncStorage.setItem(ACOLOR_KEY, color)

export const getAColorUse = () => readJson(ACOLORUSE_KEY, DEFAULT_ACOLORUSE)
export const setAColorUse = (aColorUse: AColorUse) => saveJson(ACOLORUSE_KEY, aColorUse)

export const getUserColors = async (): Promise<UserColorSettings> => {
    const { enabled, colors } = await readJson(USER_COLORS_KEY, DEFAULT_USER_COLORS)
    return { enabled, colors: Object.fromEntries(Object.entries(colors ?? {}).filter(([, color]) => isColor(color))) }
}
export const setUserColors = (userColors: UserColorSettings) => saveJson(USER_COLORS_KEY, userColors)

export const getSuggestionsEnabled = async () => (await AsyncStorage.getItem(SUGGESTIONS_KEY)) !== "false"
export const setSuggestionsEnabled = (enabled: boolean) => AsyncStorage.setItem(SUGGESTIONS_KEY, enabled.toString())
