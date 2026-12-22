import { useCallback, useRef } from "react"
import { useShallow } from "zustand/react/shallow"

import { useSettingsStore } from "@/stores/useSettingsStore"
import { Theme, User } from "@/types"
import { BottomSheetRef } from "@/components/native/bottom-sheet/appBottomSheet"
import { CARD_SHADOW, DEFAULT_ACOLOR, FLOAT_SHADOW, GARDEN_GREEN_DARK } from "@/lib/theme"

export type TintKey = "mint" | "sky" | "lilac" | "butter" | "peach"

type Palette = {
    background: string // the ground every screen sits on (warm cream in light)
    surface: string // cards, rows and floating controls
    secondaryBackground: string // quiet fills: chips, inputs, ghost buttons, pressed rows
    groupedBackground: string // Settings-style screens
    groupedCell: string // cells on a grouped screen
    separator: string
    opaqueSeparator: string
    label: string
    secondaryLabel: string
    strongLabel: string // between label and secondaryLabel, for dense body text
    red: string
    redSoft: string
    // Five soft fields, each with one job (see DESIGN.md), plus a solid dot per field.
    tints: Record<TintKey, string>
    dots: Record<TintKey, string>
    scrim: string // dims the main screen while the drawer is open
}

// Garden palette, shared with Plouto: light is the home appearance (cream
// ground, white cards, warm ink); dark keeps a warm near-black ground; true
// dark is the OLED variant. Hex values so they mix with alpha suffixes and
// can be handed to Reanimated.
export const GARDEN_PALETTE: Record<Theme, Palette> = {
    light: {
        background: "#FBF7F0",
        surface: "#FFFFFF",
        secondaryBackground: "#F3EEE5",
        groupedBackground: "#FBF7F0",
        groupedCell: "#FFFFFF",
        separator: "#ECE5D8",
        opaqueSeparator: "#DCD3C4",
        label: "#1F2A22",
        secondaryLabel: "#626A60",
        strongLabel: "#3A453C",
        red: "#C2452F",
        redSoft: "#FBE3DC",
        tints: { mint: "#DCF1E2", sky: "#DDEBF8", lilac: "#EAE3F8", butter: "#FBEFC8", peach: "#FCE4D4" },
        dots: { mint: "#3FA36B", sky: "#5B9BD5", lilac: "#9B82D3", butter: "#E3AE3C", peach: "#F08A6C" },
        scrim: "#1F2A22",
    },
    dark: {
        background: "#120F10",
        surface: "#1F1B1C",
        secondaryBackground: "#2B2627",
        groupedBackground: "#120F10",
        groupedCell: "#1F1B1C",
        separator: "#2A2526",
        opaqueSeparator: "#3A3435",
        label: "#F6F1EA",
        secondaryLabel: "#ABA49C",
        strongLabel: "#DDD6CD",
        red: "#FF7A66",
        redSoft: "#3A1F1A",
        tints: { mint: "#17291F", sky: "#16222F", lilac: "#231E31", butter: "#2A2414", peach: "#2E2019" },
        dots: { mint: "#5CC48A", sky: "#6FA9DE", lilac: "#A993DC", butter: "#E9BC55", peach: "#F49A7E" },
        scrim: "#000000",
    },
    "true dark": {
        background: "#000000",
        surface: "#141213",
        secondaryBackground: "#211E1F",
        groupedBackground: "#000000",
        groupedCell: "#141213",
        separator: "#221F20",
        opaqueSeparator: "#332E2F",
        label: "#F6F1EA",
        secondaryLabel: "#ABA49C",
        strongLabel: "#DDD6CD",
        red: "#FF7A66",
        redSoft: "#331A15",
        tints: { mint: "#10221A", sky: "#0F1A26", lilac: "#1B1628", butter: "#211C0D", peach: "#26190F" },
        dots: { mint: "#5CC48A", sky: "#6FA9DE", lilac: "#A993DC", butter: "#E9BC55", peach: "#F49A7E" },
        scrim: "#000000",
    },
}

// Readable text on a filled accent: dark ink on light accents, white on deep ones.
function onColor(hex: string) {
    const value = hex.replace("#", "")
    if (value.length < 6) return "#FFFFFF"
    const r = parseInt(value.slice(0, 2), 16)
    const g = parseInt(value.slice(2, 4), 16)
    const b = parseInt(value.slice(4, 6), 16)
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
    return luminance > 0.62 ? "#0E1F15" : "#FFFFFF"
}

function makeVars(theme: Theme, aColor: string, fontSize: number) {
    const palette = GARDEN_PALETTE[theme] ?? GARDEN_PALETTE.light
    const isLight = theme === "light"

    // The default garden green gets its lighter sibling in dark appearances;
    // a colour the user picked is used as-is.
    const accent = !isLight && aColor.toUpperCase() === DEFAULT_ACOLOR ? GARDEN_GREEN_DARK : aColor

    return {
        backgroundColor: palette.background,
        secondaryBackgroundColor: palette.secondaryBackground,
        groupedBackgroundColor: palette.groupedBackground,
        groupedCellColor: palette.groupedCell,
        borderColor: palette.separator,
        secondaryBorderColor: palette.opaqueSeparator,
        textColor: palette.label,
        secondaryTextColor: palette.secondaryLabel,
        tertiaryTextColor: palette.strongLabel,
        dangerColor: palette.red,
        dangerSoftColor: palette.redSoft,
        accentColor: accent,
        // Text and icons on a filled accent surface.
        onAccentColor: onColor(accent),
        // A soft field of the accent: selected rows, chips, the active drawer item.
        accentSoftColor: `${accent}${isLight ? "1F" : "29"}`,
        surfaceColor: palette.surface,
        tints: palette.tints,
        dots: palette.dots,
        scrimColor: palette.scrim,
        // Cards lift with a warm shadow in light; dark relies on the tonal step.
        cardShadow: isLight ? CARD_SHADOW : null,
        floatShadow: isLight ? FLOAT_SHADOW : null,
        textSize: fontSize / 2,
        labelSize: fontSize / 3,
    }
}

const varsCache = new Map<string, ReturnType<typeof makeVars>>()

function buildVars(theme: Theme, aColor: string, fontSize: number) {
    const key = `${theme}|${aColor}|${fontSize}`
    let vars = varsCache.get(key)
    if (!vars) {
        // Dragging the text-size or colour pickers makes many keys; keep it small.
        if (varsCache.size > 24) varsCache.clear()
        vars = makeVars(theme, aColor, fontSize)
        varsCache.set(key, vars)
    }
    return vars
}

function capitalize(str: string) {
    if (!str) return str
    return str.charAt(0).toUpperCase() + str.slice(1)
}

export default function useThemes() {
    // Select only what the theme needs: without a selector every component using
    // this hook (~100 of them) re-rendered on any settings store change.
    const { theme, aColor, userColors, fontSize, user } = useSettingsStore(
        useShallow((state) => ({
            theme: state.theme,
            aColor: state.aColor,
            userColors: state.userColors,
            fontSize: state.fontSize,
            user: state.user,
        }))
    )

    const bottomSheetRef = useRef<BottomSheetRef>(null)

    const open = useCallback(() => {
        bottomSheetRef.current?.expand()
    }, [])

    const close = useCallback(() => {
        bottomSheetRef.current?.close()
    }, [])

    const palette = GARDEN_PALETTE[theme] ?? GARDEN_PALETTE.light
    const isLight = theme === "light"
    // Shared, cached object: every component gets the same `vars` for the same
    // theme, so a theme switch builds it once instead of once per component.
    const vars = buildVars(theme, aColor, fontSize)

    const getLabelColor = useCallback(
        (givenUser?: User) => {
            const defaultColor = palette.secondaryLabel

            if (!userColors.enabled) return defaultColor
            if (!user) return defaultColor

            const selectedUser = givenUser ?? user
            const userKey = capitalize(selectedUser) as keyof typeof userColors

            return userColors.colors[userKey] ?? defaultColor
        },
        [theme, user, userColors]
    )

    const appearance: "light" | "dark" = theme === "light" ? "light" : "dark"

    return {
        actions: {
            open,
            close,
            getLabelColor,
        },

        refs: {
            bottomSheetRef,
        },

        vars,
        isLight,
        appearance,
        theme,
    }
}
