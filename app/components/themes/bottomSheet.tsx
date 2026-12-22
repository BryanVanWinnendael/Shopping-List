import { RefObject } from "react"
import { StyleSheet, Text, View } from "react-native"
import ExpoBottomSheet from "@expo/ui/community/bottom-sheet"
import { Check } from "lucide-react-native"
import { PressableScale } from "pressto"

import { useSettingsStore } from "@/stores/useSettingsStore"
import { Theme } from "@/types"
import { THEMES } from "@/lib/constants"
import useThemes, { GARDEN_PALETTE } from "@/hooks/themes/useThemes"
import {
    DEFAULT_ACOLOR,
    GARDEN_GREEN_DARK,
    BORDER_RADIUS_FULL,
    BORDER_RADIUS_M,
    BORDER_RADIUS_S,
    DISPLAY_FONT,
    SPACING,
} from "@/lib/theme"
import AppBottomSheet from "@/components/native/bottom-sheet/appBottomSheet"
import { switchTheme } from "@/components/themes/themeTransition"

type Props = {
    close: () => void
    sheetRef: RefObject<ExpoBottomSheet | null>
}

// Swatches for the preview tiles: each tile shows its own appearance no matter
// which one is active, so they read the palette directly.
const preview = (theme: Theme) => {
    const p = GARDEN_PALETTE[theme]
    return {
        ground: p.background,
        surface: p.surface,
        line: p.secondaryBackground,
        ink: p.label,
        green: theme === "light" ? DEFAULT_ACOLOR : GARDEN_GREEN_DARK,
    }
}
const PREVIEWS: Record<Theme, ReturnType<typeof preview>> = {
    light: preview("light"),
    dark: preview("dark"),
    "true dark": preview("true dark"),
}

const RING = 2.5

function ThemePreview({ theme }: { theme: Theme }) {
    const { vars } = useThemes()
    const p = PREVIEWS[theme] ?? PREVIEWS.light

    // A hairline keeps the cream tile readable on the cream sheet.
    return (
        <View style={[styles.preview, { backgroundColor: p.ground, borderColor: vars.borderColor }]}>
            {[0, 1].map((row) => (
                <View key={row} style={[styles.miniCard, { backgroundColor: p.surface }]}>
                    <View style={[styles.miniBadge, { backgroundColor: row === 0 ? p.green : p.line }]} />
                    <View style={styles.miniLines}>
                        <View style={[styles.miniLine, { backgroundColor: p.ink, width: row === 0 ? "80%" : "60%" }]} />
                        <View style={[styles.miniLine, styles.miniLineShort, { backgroundColor: p.line }]} />
                    </View>
                </View>
            ))}
        </View>
    )
}

export default function BottomSheet({ close, sheetRef }: Props) {
    const { vars } = useThemes()
    const theme = useSettingsStore((state) => state.theme)

    // The circular reveal from the top-left corner (components/themes/themeTransition.tsx).
    const selectTheme = (newTheme: Theme) => {
        void switchTheme(newTheme)
    }

    return (
        <AppBottomSheet
            ref={sheetRef}
            index={-1}
            snapPoints={["32%"]}
            enablePanDownToClose
            onClose={close}
            backgroundMode="adaptive"
        >
            <View style={styles.container}>
                <Text accessibilityRole="header" style={[styles.sheetTitle, { color: vars.textColor }]}>
                    Appearance
                </Text>

                <View style={styles.options}>
                    {THEMES.map((item) => {
                        const isSelected = theme === item.key

                        return (
                            <PressableScale
                                key={item.key}
                                onPress={() => selectTheme(item.key)}
                                accessibilityRole="button"
                                accessibilityLabel={`${item.label} appearance`}
                                accessibilityState={{ selected: isSelected }}
                                style={styles.option}
                            >
                                <View
                                    style={[
                                        styles.ring,
                                        { borderColor: isSelected ? vars.accentColor : "transparent" },
                                    ]}
                                >
                                    <ThemePreview theme={item.key} />
                                </View>

                                <View style={styles.labelRow}>
                                    {isSelected && (
                                        <View style={[styles.check, { backgroundColor: vars.accentColor }]}>
                                            <Check size={11} color={vars.onAccentColor} strokeWidth={3.4} />
                                        </View>
                                    )}
                                    <Text
                                        numberOfLines={1}
                                        style={[
                                            styles.label,
                                            { color: isSelected ? vars.textColor : vars.secondaryTextColor },
                                        ]}
                                    >
                                        {item.label}
                                    </Text>
                                </View>
                            </PressableScale>
                        )
                    })}
                </View>
            </View>
        </AppBottomSheet>
    )
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: SPACING.l,
        paddingTop: SPACING.s,
    },
    sheetTitle: {
        fontFamily: DISPLAY_FONT,
        fontSize: 22,
        fontWeight: "800",
        letterSpacing: -0.3,
        marginHorizontal: 4,
        marginBottom: SPACING.l,
    },
    options: {
        flexDirection: "row",
        gap: SPACING.m,
    },
    option: {
        flex: 1,
        alignItems: "center",
    },
    ring: {
        alignSelf: "stretch",
        borderWidth: RING,
        borderRadius: BORDER_RADIUS_M + RING + 2,
        borderCurve: "continuous",
        padding: 2,
    },
    preview: {
        height: 92,
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
        borderWidth: StyleSheet.hairlineWidth,
        padding: 8,
        gap: 6,
        justifyContent: "center",
    },
    miniCard: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        padding: 6,
        borderRadius: BORDER_RADIUS_S - 4,
        borderCurve: "continuous",
    },
    miniBadge: {
        width: 16,
        height: 16,
        borderRadius: 5.5,
    },
    miniLines: {
        flex: 1,
        gap: 3,
    },
    miniLine: {
        height: 4,
        borderRadius: BORDER_RADIUS_FULL,
    },
    miniLineShort: {
        width: "40%",
    },
    labelRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        marginTop: SPACING.s,
        minHeight: 22,
    },
    check: {
        width: 18,
        height: 18,
        borderRadius: BORDER_RADIUS_FULL,
        alignItems: "center",
        justifyContent: "center",
    },
    label: {
        fontFamily: DISPLAY_FONT,
        fontSize: 15,
        fontWeight: "700",
    },
})
