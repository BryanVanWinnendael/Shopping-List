import AsyncStorage from "@react-native-async-storage/async-storage"
import type { CustomTheme, ThemeId } from "@/types"
import type { Palette } from "@/hooks/themes/useThemes"
import { contrast, mixColors, pushUntil } from "@/lib/color"

const CUSTOM_THEMES_KEY = "app_customThemes"

export const DEFAULT_THEME_NAME = "My theme"
export const MAX_THEME_NAME_LENGTH = 20

/** The colors a person picks. Everything else is made from these. */
export type ThemeColors = Pick<CustomTheme, "background" | "surface" | "accent">

const HEX = /^#[0-9a-f]{6}$/i

const isCustomTheme = (value: Partial<CustomTheme> | null): value is CustomTheme =>
    !!value &&
    typeof value.id === "string" &&
    value.id.startsWith("custom:") &&
    typeof value.name === "string" &&
    HEX.test(value.background ?? "") &&
    HEX.test(value.accent ?? "") &&
    (value.surface === null || HEX.test(value.surface ?? ""))

export const getCustomThemes = async (): Promise<CustomTheme[]> => {
    try {
        const stored = JSON.parse((await AsyncStorage.getItem(CUSTOM_THEMES_KEY)) ?? "[]")
        return Array.isArray(stored) ? stored.filter(isCustomTheme) : []
    } catch {
        return []
    }
}

export const setCustomThemes = async (themes: CustomTheme[]) => {
    await AsyncStorage.setItem(CUSTOM_THEMES_KEY, JSON.stringify(themes))
}

export const findCustomTheme = (themes: CustomTheme[], id: ThemeId) => themes.find((theme) => theme.id === id)

const BLACK = "#000000"
const WHITE = "#FFFFFF"

// Contrast ratios (WCAG): 4.5 for text, 3 for buttons and other shapes.
const TEXT_CONTRAST = 4.5
const SHAPE_CONTRAST = 3
// Icons on their own soft tint, which are never the only sign of something.
const DOT_CONTRAST = 2.5

/** Light themes have dark text. White text wins as soon as it is readable. */
export function isLightGround(background: string) {
    "worklet"
    return contrast(background, WHITE) < TEXT_CONTRAST
}

/**
 * A whole palette from two or three picked colors. The text always follows the
 * background, and colors that would be hard to see shift just enough. Runs on
 * the UI thread as well, so the editor's preview can follow the finger.
 */
export function buildCustomPalette(colors: ThemeColors): Palette & { accent: string; onAccent: string } {
    "worklet"
    const { background } = colors
    const isLight = isLightGround(background)
    // Text goes towards `ink`; fields that need more contrast with it go the other way.
    const ink = isLight ? BLACK : WHITE
    const away = isLight ? WHITE : BLACK
    const asField = (color: string) => pushUntil(color, away, [ink], TEXT_CONTRAST + 0.5)

    let surface = colors.surface
    if (!surface) {
        surface = mixColors(background, WHITE, isLight ? 0.7 : 0.07)
        // No room to go lighter under white text: cards sink in instead.
        if (!isLight && contrast(surface, WHITE) < TEXT_CONTRAST + 0.5) surface = mixColors(background, BLACK, 0.18)
    }
    surface = asField(surface)

    const quiet = asField(mixColors(isLight ? background : surface, ink, isLight ? 0.05 : 0.08))

    const dotColors = isLight
        ? { mint: "#3FA36B", sky: "#5B9BD5", lilac: "#9B82D3", butter: "#E3AE3C", peach: "#F08A6C" }
        : { mint: "#5CC48A", sky: "#6FA9DE", lilac: "#A993DC", butter: "#E9BC55", peach: "#F49A7E" }
    const redColor = isLight ? "#C2452F" : "#FF7A66"

    const tint = (color: string) => asField(mixColors(surface, color, isLight ? 0.2 : 0.14))
    const tints = {
        mint: tint(dotColors.mint),
        sky: tint(dotColors.sky),
        lilac: tint(dotColors.lilac),
        butter: tint(dotColors.butter),
        peach: tint(dotColors.peach),
    }
    const dot = (color: string, field: string) => pushUntil(color, ink, [field, surface], DOT_CONTRAST)
    const redSoft = tint(redColor)

    const fields = [background, surface, quiet, tints.mint, tints.sky, tints.lilac, tints.butter, tints.peach]
    const label = pushUntil(mixColors(ink, background, isLight ? 0.14 : 0.06), ink, fields, 7)
    const accent = pushUntil(colors.accent, ink, [background, surface], SHAPE_CONTRAST)

    return {
        background,
        surface,
        secondaryBackground: quiet,
        groupedBackground: background,
        groupedCell: surface,
        separator: mixColors(surface, ink, 0.09),
        opaqueSeparator: mixColors(surface, ink, 0.17),
        label,
        secondaryLabel: pushUntil(mixColors(label, background, 0.35), ink, fields, TEXT_CONTRAST),
        strongLabel: pushUntil(mixColors(label, background, 0.15), ink, fields, 5.5),
        red: pushUntil(redColor, ink, [redSoft, surface, background], TEXT_CONTRAST),
        redSoft,
        tints,
        dots: {
            mint: dot(dotColors.mint, tints.mint),
            sky: dot(dotColors.sky, tints.sky),
            lilac: dot(dotColors.lilac, tints.lilac),
            butter: dot(dotColors.butter, tints.butter),
            peach: dot(dotColors.peach, tints.peach),
        },
        scrim: isLight ? label : BLACK,
        accent,
        onAccent: contrast(accent, WHITE) >= SHAPE_CONTRAST ? WHITE : "#0E1F15",
    }
}

/**
 * The colors after picking a new one. Own card colors are dropped when the
 * background turns from light to dark or back: they were picked for other text.
 */
export function withThemeColor(colors: ThemeColors, part: keyof ThemeColors, hex: string): ThemeColors {
    "worklet"
    const next = { background: colors.background, surface: colors.surface, accent: colors.accent, [part]: hex }
    if (part === "background" && isLightGround(hex) !== isLightGround(colors.background)) next.surface = null
    return next
}
