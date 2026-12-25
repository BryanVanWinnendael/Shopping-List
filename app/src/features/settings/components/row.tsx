import { ReactNode } from "react"
import { StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native"
import { PressableScale } from "pressto"
import { LucideIcon } from "lucide-react-native"
import { TintBadge } from "@/components/ui"
import useThemes from "@/theme/useThemes"
import { BORDER_RADIUS_FULL, DISPLAY_FONT, SPACING } from "@/theme/tokens"
import { TintKey } from "@/theme/palettes"

/** Left inset of the hairline between rows: past the badge, aligned with the text. */
export const ROW_DIVIDER_INSET = SPACING.l + 36 + SPACING.m

/**
 * One settings row inside a grouped card: a tinted badge, a title with an
 * optional muted line, and a control on the right.
 */
export function SettingsRow({
    Icon,
    tint,
    title,
    subtitle,
    right,
    children,
    style,
}: {
    Icon?: LucideIcon
    tint?: TintKey
    title: string
    subtitle?: string
    right?: ReactNode
    children?: ReactNode
    style?: StyleProp<ViewStyle>
}) {
    const { vars } = useThemes()

    return (
        <View style={style}>
            <View style={styles.row}>
                {Icon && tint ? <TintBadge Icon={Icon} tint={tint} /> : null}

                <View style={styles.text}>
                    <Text style={[styles.title, { color: vars.textColor }]}>{title}</Text>
                    {subtitle ? (
                        <Text style={[styles.subtitle, { color: vars.secondaryTextColor }]}>{subtitle}</Text>
                    ) : null}
                </View>

                {right}
            </View>

            {children}
        </View>
    )
}

/** Small quiet pill for a row action ("Read", "Edit"). */
export function RowPill({
    label,
    onPress,
    accessibilityLabel,
}: {
    label: string
    onPress: () => void
    accessibilityLabel?: string
}) {
    const { vars } = useThemes()

    return (
        <PressableScale
            onPress={onPress}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel ?? label}
            style={[styles.pill, { backgroundColor: vars.secondaryBackgroundColor }]}
        >
            <Text style={[styles.pillLabel, { color: vars.textColor }]}>{label}</Text>
        </PressableScale>
    )
}

/** Round color swatch that opens a picker. The color is the user's own pick. */
export function Swatch({ color, onPress, label }: { color: string; onPress: () => void; label: string }) {
    const { vars } = useThemes()

    return (
        <PressableScale
            onPress={onPress}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={label}
            style={[styles.swatchRing, { backgroundColor: vars.secondaryBackgroundColor }]}
        >
            <View style={[styles.swatch, { backgroundColor: color }]} />
        </PressableScale>
    )
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        minHeight: 64,
        paddingVertical: SPACING.m,
        paddingHorizontal: SPACING.l,
    },
    text: {
        flex: 1,
        minWidth: 0,
    },
    title: {
        fontSize: 17,
        fontWeight: "500",
    },
    subtitle: {
        fontSize: 13,
        lineHeight: 18,
        marginTop: 2,
    },
    pill: {
        minHeight: 36,
        paddingHorizontal: 16,
        borderRadius: BORDER_RADIUS_FULL,
        alignItems: "center",
        justifyContent: "center",
    },
    pillLabel: {
        fontFamily: DISPLAY_FONT,
        fontSize: 15,
        fontWeight: "700",
    },
    swatchRing: {
        width: 36,
        height: 36,
        borderRadius: BORDER_RADIUS_FULL,
        alignItems: "center",
        justifyContent: "center",
    },
    swatch: {
        width: 26,
        height: 26,
        borderRadius: BORDER_RADIUS_FULL,
    },
})
