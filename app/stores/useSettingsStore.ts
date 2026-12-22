import { create } from "zustand"
import { AColorUse, Theme, User, UserColorSettings } from "@/types"
import { DEFAULT_USER_COLORS, getUser, getUserColors, setUser, setUserColors } from "@/lib/user"
import { DEFAULT_ACOLOR, DEFAULT_ACOLORUSE, LEGACY_DEFAULT_ACOLOR, getTheme, setTheme } from "@/lib/theme"
import {
    getAColor,
    getAColorUse,
    getFontSize,
    getNewUI,
    setAColor,
    setAColorUse,
    setFontSize,
    setNewUI,
} from "@/lib/settings"

type SettingsState = {
    fontSize: number
    user: User | null
    theme: Theme
    aColor: string
    aColorUse: AColorUse
    userColors: UserColorSettings
    showFontSizeSheet: boolean
    newUI: boolean

    setFontSize: (value: number) => void
    loadSettings: () => Promise<void>
    setUser: (user: User) => Promise<void>
    setTheme: (theme: Theme) => void
    setAColor: (color: string) => void
    setAColorUse: (use: AColorUse) => void
    setUserColors: (userColors: UserColorSettings) => void
    setShowFontSizeSheet: (value: boolean) => void
    setNewUI: (value: boolean) => void
}

export const useSettingsStore = create<SettingsState>((set) => ({
    fontSize: 35,
    user: null,
    theme: "light",
    aColor: DEFAULT_ACOLOR,
    aColorUse: DEFAULT_ACOLORUSE,
    userColors: DEFAULT_USER_COLORS,
    showFontSizeSheet: false,
    newUI: true,

    // Read everything in parallel and apply it in one update, so the app
    // re-renders once on startup instead of once per setting.
    loadSettings: async () => {
        const [fontSize, user, theme, aColor, aColorUse, userColors, newUI] = await Promise.all([
            getFontSize(),
            getUser(),
            getTheme(),
            getAColor(),
            getAColorUse(),
            getUserColors(),
            getNewUI(),
        ])

        const next: Partial<SettingsState> = {}
        if (fontSize !== null) next.fontSize = parseInt(fontSize, 10)
        if (user !== null) next.user = user
        if (theme !== null) next.theme = theme as Theme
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

    setTheme: async (theme: Theme) => {
        set({ theme })
        await setTheme(theme)
    },

    setFontSize: async (value: number) => {
        set({ fontSize: value })
        await setFontSize(value)
    },

    setAColor: async (aColor: string) => {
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
}))
