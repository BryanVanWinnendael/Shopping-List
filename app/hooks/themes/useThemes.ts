import { useCallback, useRef } from "react"
import { useShallow } from "zustand/react/shallow"

import { useSettingsStore } from "@/stores/useSettingsStore"
import { Theme, User } from "@/types"
import { BottomSheetRef } from "@/components/native/bottom-sheet/appBottomSheet"

type Palette = {
    background: string // systemBackground
    secondaryBackground: string // secondarySystemBackground (cards, pressed rows)
    groupedBackground: string // systemGroupedBackground (Settings-style screens)
    groupedCell: string // secondarySystemGroupedBackground (cells on a grouped screen)
    separator: string
    opaqueSeparator: string
    label: string
    secondaryLabel: string
    strongLabel: string // between label and secondaryLabel, for dense body text
    red: string
}

const IOS_PALETTE: Record<Theme, Palette> = {
    light: {
        background: "#FFFFFF",
        secondaryBackground: "#F2F2F7",
        groupedBackground: "#F2F2F7",
        groupedCell: "#FFFFFF",
        separator: "#E5E5EA",
        opaqueSeparator: "#C6C6C8",
        label: "#000000",
        secondaryLabel: "#8A8A8E",
        strongLabel: "#3C3C43",
        red: "#FF3B30",
    },
    dark: {
        background: "#1C1C1E",
        secondaryBackground: "#2C2C2E",
        groupedBackground: "#1C1C1E",
        groupedCell: "#2C2C2E",
        separator: "#38383A",
        opaqueSeparator: "#48484A",
        label: "#FFFFFF",
        secondaryLabel: "#98989F",
        strongLabel: "#EBEBF5",
        red: "#FF453A",
    },
    "true dark": {
        background: "#000000",
        secondaryBackground: "#1C1C1E",
        groupedBackground: "#000000",
        groupedCell: "#1C1C1E",
        separator: "#2C2C2E",
        opaqueSeparator: "#38383A",
        label: "#FFFFFF",
        secondaryLabel: "#98989F",
        strongLabel: "#EBEBF5",
        red: "#FF453A",
    },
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

    // iOS system palette (UIKit semantic colors, resolved to hex so they can be
    // mixed with alpha suffixes and passed to Reanimated). "dark" uses the
    // elevated dark surfaces, "true dark" the pure-black base surfaces.
    const palette = IOS_PALETTE[theme] ?? IOS_PALETTE.light

    const textSize = fontSize / 2
    const labelSize = fontSize / 3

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

        vars: {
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
            accentColor: aColor,
            textSize,
            labelSize,
        },
        appearance,
        theme,
    }
}
