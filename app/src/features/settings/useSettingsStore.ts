import { create } from "zustand"
import * as storage from "@/features/settings/storage"
import { getUser, setUser } from "@/features/users/storage"
import { setSessionUser } from "@/lib/session"
import { findCustomTheme } from "@/theme/customTheme"
import { DEFAULT_ACOLOR, DEFAULT_FONT_SIZE, LEGACY_DEFAULT_ACOLOR } from "@/theme/tokens"
import { AColorUse, CustomTheme, ThemeId, User, UserColorSettings } from "@/types"

type Settings = {
    user: User | null
    fontSize: number
    theme: ThemeId
    customThemes: CustomTheme[]
    aColor: string
    aColorUse: AColorUse
    userColors: UserColorSettings
    /** Off means that nothing is sent to learn from either. */
    suggestionsEnabled: boolean
}

export type SettingsState = Settings & {
    loadSettings: () => Promise<void>
    setUser: (user: User) => Promise<void>
    setFontSize: (value: number) => Promise<void>
    setTheme: (theme: ThemeId) => Promise<void>
    /** Adds the theme, or replaces the one with the same id. */
    saveCustomTheme: (theme: CustomTheme) => Promise<void>
    deleteCustomTheme: (id: CustomTheme["id"]) => Promise<void>
    /** Sets the accent of the theme that is on: a custom theme has one of its own. */
    setAColor: (color: string) => Promise<void>
    setAColorUse: (use: AColorUse) => Promise<void>
    setUserColors: (userColors: UserColorSettings) => Promise<void>
    setSuggestionsEnabled: (value: boolean) => Promise<void>
}

/** The accent as it was picked, for the theme that is on. */
export const selectAccent = ({ customThemes, theme, aColor }: SettingsState) =>
    findCustomTheme(customThemes, theme)?.accent ?? aColor

export const useSettingsStore = create<SettingsState>((set, get) => ({
    user: null,
    fontSize: DEFAULT_FONT_SIZE,
    theme: "light",
    customThemes: [],
    aColor: DEFAULT_ACOLOR,
    aColorUse: storage.DEFAULT_ACOLORUSE,
    userColors: storage.DEFAULT_USER_COLORS,
    suggestionsEnabled: true,

    // Read everything in parallel and apply it in one update, so the app
    // re-renders once on startup instead of once per setting.
    loadSettings: async () => {
        const [user, fontSize, theme, customThemes, aColor, aColorUse, userColors, suggestionsEnabled] =
            await Promise.all([
                getUser(),
                storage.getFontSize(),
                storage.getTheme(),
                storage.getCustomThemes(),
                storage.getAColor(),
                storage.getAColorUse(),
                storage.getUserColors(),
                storage.getSuggestionsEnabled(),
            ])

        setSessionUser(user)
        const next: Partial<Settings> = { user, customThemes, aColorUse, userColors, suggestionsEnabled }
        if (fontSize !== null) next.fontSize = parseInt(fontSize, 10) || DEFAULT_FONT_SIZE
        if (theme !== null) next.theme = theme
        // Its custom theme is gone.
        if (theme?.startsWith("custom:") && !findCustomTheme(customThemes, theme)) next.theme = "light"
        // The old default (systemBlue) was saved like a choice; treat it as "never picked".
        if (aColor !== null && aColor.toUpperCase() !== LEGACY_DEFAULT_ACOLOR) next.aColor = aColor

        set(next)
    },

    setUser: async (user) => {
        setSessionUser(user)
        set({ user })
        await setUser(user)
    },

    setFontSize: async (fontSize) => {
        set({ fontSize })
        await storage.setFontSize(fontSize)
    },

    setTheme: async (theme) => {
        set({ theme })
        await storage.setTheme(theme)
    },

    saveCustomTheme: async (theme) => {
        const { customThemes } = get()
        const next = findCustomTheme(customThemes, theme.id)
            ? customThemes.map((item) => (item.id === theme.id ? theme : item))
            : [...customThemes, theme]

        set({ customThemes: next })
        await storage.setCustomThemes(next)
    },

    deleteCustomTheme: async (id) => {
        const { customThemes, theme } = get()
        const next = customThemes.filter((item) => item.id !== id)

        set({ customThemes: next, theme: theme === id ? "light" : theme })
        await Promise.all([storage.setCustomThemes(next), theme === id ? storage.setTheme("light") : null])
    },

    setAColor: async (aColor) => {
        const { customThemes, theme, saveCustomTheme } = get()
        const custom = findCustomTheme(customThemes, theme)
        if (custom) return saveCustomTheme({ ...custom, accent: aColor })

        set({ aColor })
        await storage.setAColor(aColor)
    },

    setAColorUse: async (aColorUse) => {
        set({ aColorUse })
        await storage.setAColorUse(aColorUse)
    },

    setUserColors: async (userColors) => {
        set({ userColors })
        await storage.setUserColors(userColors)
    },

    setSuggestionsEnabled: async (suggestionsEnabled) => {
        set({ suggestionsEnabled })
        await storage.setSuggestionsEnabled(suggestionsEnabled)
    },
}))
