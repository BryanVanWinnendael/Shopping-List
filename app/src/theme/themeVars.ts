import { onColor } from "@/theme/color"
import { buildCustomPalette, isLightGround } from "@/theme/customTheme"
import { GARDEN_PALETTE } from "@/theme/palettes"
import { CARD_SHADOW, DEFAULT_ACOLOR, FLOAT_SHADOW, GARDEN_GREEN_DARK } from "@/theme/tokens"
import { CustomTheme, Theme, ThemeId } from "@/types"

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

/** Cached, so every component gets the same object for the same theme. */
export function buildVars(theme: ThemeId, custom: CustomTheme | undefined, aColor: string, fontSize: number) {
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
