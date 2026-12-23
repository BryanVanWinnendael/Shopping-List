import { create } from "zustand"
import { AColorUse, CustomTheme, ThemeId, User, UserColorSettings } from "@/types"
import { DEFAULT_USER_COLORS, getUser, getUserColors, setUser, setUserColors } from "@/lib/user"
import { DEFAULT_ACOLOR, DEFAULT_ACOLORUSE, LEGACY_DEFAULT_ACOLOR, getTheme, setTheme } from "@/lib/theme"
import { findCustomTheme, getCustomThemes, setCustomThemes } from "@/lib/customTheme"
import {
    getAColor,
    getAColorUse,
    getFontSize,
    getNewUI,
    getSuggestionsEnabled,
    setAColor,
    setAColorUse,
    setFontSize,
    setNewUI,
    setSuggestionsEnabled,
} from "@/lib/settings"

type SettingsState = {
    fontSize: number
    user: User | null
    theme: ThemeId
    customThemes: CustomTheme[]
    aColor: string
    aColorUse: AColorUse
    userColors: UserColorSettings
    showFontSizeSheet: boolean
    newUI: boolean
    /** Off means that nothing is sent to learn from either. */
    suggestionsEnabled: boolean

    setFontSize: (value: number) => void
    loadSettings: () => Promise<void>
    setUser: (user: User) => Promise<void>
    setTheme: (theme: ThemeId) => void
    /** Adds the theme, or replaces the one with the same id. */
    saveCustomTheme: (theme: CustomTheme) => void
    deleteCustomTheme: (id: CustomTheme["id"]) => void
    /** Sets the accent of the theme that is on: a custom theme has one of its own. */
    setAColor: (color: string) => void
    setAColorUse: (use: AColorUse) => void
    setUserColors: (userColors: UserColorSettings) => void
    setShowFontSizeSheet: (value: boolean) => void
    setNewUI: (value: boolean) => void
    setSuggestionsEnabled: (value: boolean) => void
}

/** The accent as it was picked, for the theme that is on. */
export const selectAccent = ({ customThemes, theme, aColor }: SettingsState) =>
    findCustomTheme(customThemes, theme)?.accent ?? aColor

export const useSettingsStore = create<SettingsState>((set, get) => ({
    fontSize: 35,
    user: null,
    theme: "light",
    customThemes: [],
    aColor: DEFAULT_ACOLOR,
    aColorUse: DEFAULT_ACOLORUSE,
    userColors: DEFAULT_USER_COLORS,
    showFontSizeSheet: false,
    newUI: true,
    suggestionsEnabled: true,

    // Read everything in parallel and apply it in one update, so the app
    // re-renders once on startup instead of once per setting.
    loadSettings: async () => {
        const [fontSize, user, theme, aColor, aColorUse, userColors, newUI, customThemes, suggestionsEnabled] =
            await Promise.all([
                getFontSize(),
                getUser(),
                getTheme(),
                getAColor(),
                getAColorUse(),
                getUserColors(),
                getNewUI(),
                getCustomThemes(),
                getSuggestionsEnabled(),
            ])

        const next: Partial<SettingsState> = { customThemes, suggestionsEnabled }
        if (fontSize !== null) next.fontSize = parseInt(fontSize, 10)
        if (user !== null) next.user = user
        if (theme !== null) next.theme = theme as ThemeId
        // Its custom theme is gone.
        if (theme?.startsWith("custom:") && !findCustomTheme(customThemes, theme as ThemeId)) next.theme = "light"
        // The old default (systemBlue) was saved like a choice; treat it as "never picked".
        if (aColor !== null && aColor.toUpperCase() !== LEGACY_DEFAULT_ACOLOR) next.aColor = aColor
        if (aColorUse !== null) next.aColorUse = aColorUse
        if (userColors !== null) next.userColors = userColors
        if (newUI !== null) next.newUI = newUI

        set(next)
    },

    setUser: async (user: User) => {
        set({ user })
        await setUser(user)
    },

    setTheme: async (theme: ThemeId) => {
        set({ theme })
        await setTheme(theme)
    },

    saveCustomTheme: async (theme: CustomTheme) => {
        const { customThemes } = get()
        const next = findCustomTheme(customThemes, theme.id)
            ? customThemes.map((item) => (item.id === theme.id ? theme : item))
            : [...customThemes, theme]
        set({ customThemes: next })
        await setCustomThemes(next)
    },

    deleteCustomTheme: async (id: CustomTheme["id"]) => {
        const { customThemes, theme } = get()
        const next = customThemes.filter((item) => item.id !== id)
        set({ customThemes: next, theme: theme === id ? "light" : theme })
        await Promise.all([setCustomThemes(next), theme === id ? setTheme("light") : null])
    },

    setFontSize: async (value: number) => {
        set({ fontSize: value })
        await setFontSize(value)
    },

    setAColor: async (aColor: string) => {
        const { customThemes, theme, saveCustomTheme } = get()
        const custom = findCustomTheme(customThemes, theme)
        if (custom) return saveCustomTheme({ ...custom, accent: aColor })

        set({ aColor })
        await setAColor(aColor)
    },

    setAColorUse: async (aColorUse: AColorUse) => {
        set({ aColorUse })
        await setAColorUse(aColorUse)
    },

    setUserColors: async (userColors: UserColorSettings) => {
        set({ userColors })
        await setUserColors(userColors)
    },

    setShowFontSizeSheet: (value: boolean) => set({ showFontSizeSheet: value }),

    setNewUI: async (value: boolean) => {
        set({ newUI: value })
        await setNewUI(value)
    },

    setSuggestionsEnabled: async (value: boolean) => {
        set({ suggestionsEnabled: value })
        await setSuggestionsEnabled(value)
    },
}))
