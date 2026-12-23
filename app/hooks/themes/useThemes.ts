import { useCallback, useRef } from "react"
import { useShallow } from "zustand/react/shallow"

import { useSettingsStore } from "@/stores/useSettingsStore"
import { CustomTheme, Theme, ThemeId, User } from "@/types"
import { BottomSheetRef } from "@/components/native/bottom-sheet/appBottomSheet"
import { onColor } from "@/lib/color"
import { buildCustomPalette, findCustomTheme, isLightGround } from "@/lib/customTheme"
import { CARD_SHADOW, DEFAULT_ACOLOR, FLOAT_SHADOW, GARDEN_GREEN_DARK } from "@/lib/theme"

export type TintKey = "mint" | "sky" | "lilac" | "butter" | "peach"

export type Palette = {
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

const getBuiltInPalette = (theme: ThemeId) => GARDEN_PALETTE[theme as Theme] ?? GARDEN_PALETTE.light

function makeVars(theme: ThemeId, custom: CustomTheme | undefined, aColor: string, fontSize: number) {
    const customPalette = custom ? buildCustomPalette(custom) : null
    const palette = customPalette ?? getBuiltInPalette(theme)
    const isLight = custom ? isLightGround(custom.background) : palette === GARDEN_PALETTE.light

    // The default garden green gets its lighter sibling in dark appearances;
    // a color the user picked is used as-is.
    const accent =
        customPalette?.accent ?? (!isLight && aColor.toUpperCase() === DEFAULT_ACOLOR ? GARDEN_GREEN_DARK : aColor)

    return {
        isLight,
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
        onAccentColor: customPalette?.onAccent ?? onColor(accent),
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

function buildVars(theme: ThemeId, custom: CustomTheme | undefined, aColor: string, fontSize: number) {
    const key = custom
        ? `${custom.background}|${custom.surface}|${custom.accent}|${fontSize}`
        : `${theme}|${aColor}|${fontSize}`
    let vars = varsCache.get(key)
    if (!vars) {
        // Dragging the text-size or color pickers makes many keys; keep it small.
        if (varsCache.size > 24) varsCache.clear()
        vars = makeVars(theme, custom, aColor, fontSize)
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
    const { theme, customTheme, aColor, userColors, fontSize, user } = useSettingsStore(
        useShallow((state) => ({
            theme: state.theme,
            customTheme: findCustomTheme(state.customThemes, state.theme),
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

    // Shared, cached object: every component gets the same `vars` for the same
    // theme, so a theme switch builds it once instead of once per component.
    const vars = buildVars(theme, customTheme, aColor, fontSize)
    const { isLight, secondaryTextColor } = vars

    const getLabelColor = useCallback(
        (givenUser?: User) => {
            const defaultColor = secondaryTextColor

            if (!userColors.enabled) return defaultColor
            if (!user) return defaultColor

            const selectedUser = givenUser ?? user
            const userKey = capitalize(selectedUser) as keyof typeof userColors

            return userColors.colors[userKey] ?? defaultColor
        },
        [secondaryTextColor, user, userColors]
    )

    const appearance: "light" | "dark" = isLight ? "light" : "dark"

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
        /** Set while one of the user's own themes is on. */
        customTheme,
    }
}
