import { ReactNode } from "react"
import { StyleSheet, Text, View } from "react-native"
import { Check, Pencil } from "lucide-react-native"
import { PressableScale } from "pressto"
import useThemes from "@/theme/useThemes"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_M, BORDER_RADIUS_S, DISPLAY_FONT, SPACING } from "@/theme/tokens"
import { Palette } from "@/theme/palettes"

const RING = 2.5
const PREVIEW_HEIGHT = 92

type Props = {
    label: string
    onPress: () => void
    children: ReactNode
    accessibilityLabel: string
    selected?: boolean
    /** Shows a pencil on the tile. */
    onEdit?: () => void
}

/** One choice in the Appearance sheet: a picture with its name below. */
export default function ThemeTile({ label, onPress, children, accessibilityLabel, selected, onEdit }: Props) {
    const { vars } = useThemes()

    return (
        <View style={styles.tile}>
            <PressableScale
                onPress={onPress}
                accessibilityRole="button"
                accessibilityLabel={accessibilityLabel}
                accessibilityState={{ selected: !!selected }}
                style={styles.option}
            >
                <View style={[styles.ring, { borderColor: selected ? vars.accentColor : "transparent" }]}>
                    {children}
                </View>

                <View style={styles.labelRow}>
                    {selected && (
                        <View style={[styles.check, { backgroundColor: vars.accentColor }]}>
                            <Check size={11} color={vars.onAccentColor} strokeWidth={3.4} />
                        </View>
                    )}
                    <Text
                        numberOfLines={1}
                        style={[styles.label, { color: selected ? vars.textColor : vars.secondaryTextColor }]}
                    >
                        {label}
                    </Text>
                </View>
            </PressableScale>

            {onEdit && (
                <PressableScale
                    onPress={onEdit}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Edit ${label}`}
                    style={[styles.edit, { backgroundColor: vars.surfaceColor }, vars.floatShadow]}
                >
                    <Pencil size={14} color={vars.textColor} strokeWidth={2.4} />
                </PressableScale>
            )}
        </View>
    )
}

/** The app in small: two cards on the background, in the theme's own colors. */
export function ThemePreview({ palette, accent }: { palette: Palette; accent: string }) {
    const { vars } = useThemes()

    // A hairline keeps the cream tile readable on the cream sheet.
    return (
        <View style={[styles.preview, { backgroundColor: palette.background, borderColor: vars.borderColor }]}>
            {[0, 1].map((row) => (
                <View key={row} style={[styles.miniCard, { backgroundColor: palette.surface }]}>
                    <View
                        style={[
                            styles.miniBadge,
                            { backgroundColor: row === 0 ? accent : palette.secondaryBackground },
                        ]}
                    />
                    <View style={styles.miniLines}>
                        <View
                            style={[
                                styles.miniLine,
                                { backgroundColor: palette.label, width: row === 0 ? "80%" : "60%" },
                            ]}
                        />
                        <View
                            style={[
                                styles.miniLine,
                                styles.miniLineShort,
                                { backgroundColor: palette.secondaryBackground },
                            ]}
                        />
                    </View>
                </View>
            ))}
        </View>
    )
}

const styles = StyleSheet.create({
    tile: {
        width: "33.333%",
        paddingHorizontal: SPACING.m / 2,
    },
    option: {
        alignItems: "center",
    },
    ring: {
        alignSelf: "stretch",
        borderWidth: RING,
        borderRadius: BORDER_RADIUS_M + RING + 2,
        borderCurve: "continuous",
        padding: 2,
    },
    edit: {
        position: "absolute",
        top: RING + SPACING.s,
        right: SPACING.m / 2 + RING + SPACING.s,
        width: 28,
        height: 28,
        borderRadius: BORDER_RADIUS_FULL,
        alignItems: "center",
        justifyContent: "center",
    },
    preview: {
        height: PREVIEW_HEIGHT,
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
        flexShrink: 1,
        fontFamily: DISPLAY_FONT,
        fontSize: 15,
        fontWeight: "700",
    },
})
