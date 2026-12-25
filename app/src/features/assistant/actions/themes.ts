import uuid from "react-native-uuid"
import { switchTheme } from "@/features/themes/components/themeTransition"
import { DEFAULT_THEME_NAME, findCustomTheme, MAX_THEME_NAME_LENGTH, withThemeColor } from "@/theme/customTheme"
import { randomTheme } from "@/features/themes/randomTheme"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import { CustomTheme, ThemeId } from "@/types"
import { AiAction } from "@/features/assistant/actions/types"

const BUILT_IN: ThemeId[] = ["light", "dark", "true dark"]

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/** Finds a built-in or own theme by its name. */
export function findThemeId(name?: string): ThemeId | undefined {
    if (!name) return undefined
    const { customThemes } = useSettingsStore.getState()
    return BUILT_IN.find((id) => sameName(id, name)) ?? customThemes.find((theme) => sameName(theme.name, name))?.id
}

/** Every theme name the user can switch to. */
export const getThemeNames = () => [...BUILT_IN, ...useSettingsStore.getState().customThemes.map(({ name }) => name)]

export const getThemeName = (id: ThemeId) =>
    findCustomTheme(useSettingsStore.getState().customThemes, id)?.name ?? `${id} mode`

/** Back to an earlier theme, or to light when that one has been deleted since. */
export function restoreTheme(id: ThemeId) {
    const exists = BUILT_IN.includes(id) || findCustomTheme(useSettingsStore.getState().customThemes, id)
    return switchTheme(exists ? id : "light")
}

/** "#7c5cff", "7C5CFF" and "#75f" as "#7C5CFF"-style hex; null for anything else. */
function toHex(color?: string) {
    const digits = color?.trim().replace(/^#/, "") ?? ""
    if (/^[0-9a-f]{3}$/i.test(digits)) return `#${digits.replace(/./g, "$&$&")}`.toUpperCase()
    return /^[0-9a-f]{6}$/i.test(digits) ? `#${digits}`.toUpperCase() : null
}

/** A name that fits and that no other theme has: "Sea", "Sea 2". */
function toFreeName(wanted: string | undefined, ownId?: string) {
    const base = wanted?.trim().slice(0, MAX_THEME_NAME_LENGTH).trim() || DEFAULT_THEME_NAME
    const isTaken = (name: string) => {
        const id = findThemeId(name)
        return id !== undefined && id !== ownId
    }

    let name = base
    for (let number = 2; isTaken(name); number++) {
        const suffix = ` ${number}`
        name = base.slice(0, MAX_THEME_NAME_LENGTH - suffix.length).trim() + suffix
    }
    return name
}

const COLOR_ERROR = "Pass the colors as hex, like '#0F2A3D'."

const colorParams = {
    background: { type: "string", description: "Hex color '#RRGGBB' behind everything." },
    cards: {
        type: "string",
        description:
            "Optional hex color of the cards, close to the background. Usually leave it out: a fitting one is made.",
    },
    accent: { type: "string", description: "Hex color '#RRGGBB' of buttons and highlights." },
}

type CreateArgs = {
    name?: string
    background?: string
    cards?: string
    accent?: string
    random?: boolean
    mode?: "light" | "dark"
}
type CreateResult = { created?: CustomTheme; before?: ThemeId; error?: string }

export const createTheme: AiAction<CreateArgs, CreateResult> = {
    name: "create_theme",
    label: "Making a theme",
    changesData: true,
    description: `Make a new theme for the app and turn it on. For a style, mood, place or thing ('nature', 'the sea', 'cozy autumn'), choose the colors yourself and don't ask which ones: a calm background (very light, or very dark for night-like styles) and an accent that stands out and fits the style. Text colors are made automatically. For a random or surprise theme pass random: true and no colors. Give it a short, fitting name of at most ${MAX_THEME_NAME_LENGTH} characters.`,
    parameters: {
        type: "object",
        properties: {
            name: { type: "string", description: "Short name in the user's language, e.g. 'Deep sea'." },
            ...colorParams,
            random: { type: "boolean", description: "True for a random theme; the app picks the colors." },
            mode: {
                type: "string",
                enum: ["light", "dark"],
                description: "Only with random, if the user asks for it.",
            },
        },
    },
    async run({ name, background, cards, accent, random, mode }) {
        const surprise = random ? randomTheme(mode === "light" || mode === "dark" ? mode : undefined) : null
        const colors = surprise?.colors ?? {
            background: toHex(background),
            surface: toHex(cards),
            accent: toHex(accent),
        }
        if (!colors.background || !colors.accent) return { error: `Needs a background and an accent. ${COLOR_ERROR}` }

        const { theme: before, saveCustomTheme } = useSettingsStore.getState()
        const created: CustomTheme = {
            id: `custom:${uuid.v4()}`,
            name: toFreeName(name || surprise?.name),
            background: colors.background,
            surface: colors.surface,
            accent: colors.accent,
        }
        saveCustomTheme(created)
        await switchTheme(created.id)
        return { created, before }
    },
    receipt: ({ created, before }) =>
        created && before
            ? {
                  ok: true,
                  text: `Made the theme ${created.name}`,
                  undo: async () => {
                      const { theme, deleteCustomTheme } = useSettingsStore.getState()
                      if (theme === created.id) await restoreTheme(before)
                      deleteCustomTheme(created.id)
                  },
              }
            : null,
}

type EditArgs = { theme?: string; name?: string; background?: string; cards?: string; accent?: string }
type EditResult = { theme?: CustomTheme; before?: CustomTheme; error?: string }

export const editTheme: AiAction<EditArgs, EditResult> = {
    name: "edit_theme",
    label: "Changing the theme",
    changesData: true,
    description:
        "Change one of the user's own themes (settings.ownThemes, with their current colors): 'make it darker', 'a warmer accent', 'rename it to Sea'. Pass only what changes. The built-in light, dark and true dark can't be changed; use create_theme for a variation on those.",
    parameters: {
        type: "object",
        properties: {
            theme: { type: "string", description: "Name of the theme to change. Leave out for the one that is on." },
            name: { type: "string", description: "New name, only when renaming." },
            ...colorParams,
        },
    },
    async run({ theme: wanted, name, background, cards, accent }) {
        const { theme: current, customThemes, saveCustomTheme } = useSettingsStore.getState()
        const id = wanted ? findThemeId(wanted) : current
        const before = id && findCustomTheme(customThemes, id)
        if (!before) {
            const names = customThemes.map((theme) => theme.name).join(", ")
            return { error: `That isn't one of the user's own themes. They have: ${names || "none yet"}.` }
        }

        let next: CustomTheme = before
        for (const [part, value] of [
            ["background", background],
            ["surface", cards],
            ["accent", accent],
        ] as const) {
            if (!value) continue
            const hex = toHex(value)
            if (!hex) return { error: COLOR_ERROR }
            next = { ...next, ...withThemeColor(next, part, hex) }
        }
        if (name?.trim()) next = { ...next, name: toFreeName(name, before.id) }
        if (next === before) return { error: "Nothing to change. Pass a new color or name." }

        saveCustomTheme(next)
        return { theme: next, before }
    },
    receipt: ({ theme, before }) =>
        theme && before
            ? {
                  ok: true,
                  text: theme.name === before.name ? `Changed the theme ${theme.name}` : `Theme is now ${theme.name}`,
                  undo: async () => {
                      const { customThemes, saveCustomTheme } = useSettingsStore.getState()
                      // Deleted in the meantime: leave it that way.
                      if (findCustomTheme(customThemes, before.id)) saveCustomTheme(before)
                  },
              }
            : null,
}
