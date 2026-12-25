import { ReactNode } from "react"
import { StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from "react-native"
import { PressableScale } from "pressto"
import { LucideIcon } from "lucide-react-native"
import Mascot from "@/components/mascot"
import { MascotMood } from "@/components/mascotArt"
import LiquidGlassView from "@/components/liquidGlassView"
import useThemes from "@/theme/useThemes"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_L, DISPLAY_FONT, SHEET_CTA_HEIGHT, SPACING } from "@/theme/tokens"
import { TintKey } from "@/theme/palettes"

/**
 * Garden design primitives (see DESIGN.md). Screens compose these instead of
 * restyling buttons, cards and titles by hand.
 */

/** One soft surface per idea: white with a warm lift, or one of the five garden tints. */
export function Card({ children, style, tint }: { children: ReactNode; style?: StyleProp<ViewStyle>; tint?: TintKey }) {
    const { vars } = useThemes()

    return (
        <View
            style={[
                styles.card,
                { backgroundColor: tint ? vars.tints[tint] : vars.surfaceColor },
                !tint && vars.cardShadow,
                style,
            ]}
        >
            {children}
        </View>
    )
}

/** Large rounded screen title, with an optional quiet line above it (a date, a count). */
export function ScreenTitle({
    title,
    eyebrow,
    style,
}: {
    title: string
    eyebrow?: string
    style?: StyleProp<ViewStyle>
}) {
    const { vars } = useThemes()

    return (
        <View style={style}>
            {eyebrow ? (
                <Text numberOfLines={1} style={[styles.eyebrow, { color: vars.secondaryTextColor }]}>
                    {eyebrow}
                </Text>
            ) : null}
            <Text accessibilityRole="header" numberOfLines={1} style={[styles.screenTitle, { color: vars.textColor }]}>
                {title}
            </Text>
        </View>
    )
}

/** Section heading: rounded, sentence case, ink. An optional action sits on the right. */
export function SectionTitle({
    children,
    action,
    onAction,
    style,
}: {
    children: ReactNode
    action?: string
    onAction?: () => void
    style?: StyleProp<ViewStyle>
}) {
    const { vars } = useThemes()

    return (
        <View style={[styles.sectionRow, style]}>
            <Text accessibilityRole="header" style={[styles.sectionTitle, { color: vars.textColor }]}>
                {children}
            </Text>
            {action && onAction ? (
                <PressableScale onPress={onAction} hitSlop={10} style={styles.sectionAction}>
                    <Text style={[styles.sectionActionText, { color: vars.accentColor }]}>{action}</Text>
                </PressableScale>
            ) : null}
        </View>
    )
}

/** Rounded display text for titles, figures and button labels. */
export function DisplayText({
    children,
    style,
    numberOfLines,
}: {
    children: ReactNode
    style?: StyleProp<TextStyle>
    numberOfLines?: number
}) {
    const { vars } = useThemes()
    return (
        <Text numberOfLines={numberOfLines} style={[styles.display, { color: vars.textColor }, style]}>
            {children}
        </Text>
    )
}

type PillVariant = "primary" | "ghost" | "danger"

/** Pill button: solid accent (primary), a quiet fill (ghost), or a soft red field (danger). */
export function PillButton({
    label,
    onPress,
    variant = "primary",
    disabled,
    Icon,
    style,
}: {
    label: string
    onPress: () => void
    variant?: PillVariant
    disabled?: boolean
    Icon?: LucideIcon
    style?: StyleProp<ViewStyle>
}) {
    const { vars } = useThemes()
    const bg =
        variant === "primary"
            ? vars.accentColor
            : variant === "danger"
              ? vars.dangerSoftColor
              : vars.secondaryBackgroundColor
    const fg = variant === "primary" ? vars.onAccentColor : variant === "danger" ? vars.dangerColor : vars.textColor

    return (
        <PressableScale
            onPress={onPress}
            enabled={!disabled}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ disabled: !!disabled }}
            style={[styles.pill, { backgroundColor: bg, opacity: disabled ? 0.45 : 1 }, style]}
        >
            {Icon ? <Icon size={18} color={fg} strokeWidth={2.4} /> : null}
            <Text numberOfLines={1} style={[styles.pillLabel, { color: fg }]}>
                {label}
            </Text>
        </PressableScale>
    )
}

/** 44pt round icon button for header and row actions. */
export function RoundButton({
    Icon,
    label,
    onPress,
    tone = "quiet",
    size = 44,
    style,
}: {
    Icon: LucideIcon
    label: string
    onPress: () => void
    tone?: "primary" | "quiet" | "surface"
    size?: number
    style?: StyleProp<ViewStyle>
}) {
    const { vars } = useThemes()
    const fg = tone === "primary" ? vars.onAccentColor : vars.textColor
    const shape = {
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: "center" as const,
        justifyContent: "center" as const,
    }
    const icon = <Icon size={size * 0.43} color={fg} strokeWidth={2.3} />

    // Floating ("surface") buttons are frosted glass, like the docked bars.
    if (tone === "surface") {
        return (
            <PressableScale
                onPress={onPress}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={label}
                style={style}
            >
                <LiquidGlassView style={shape}>{icon}</LiquidGlassView>
            </PressableScale>
        )
    }

    return (
        <PressableScale
            onPress={onPress}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={label}
            style={[
                shape,
                { backgroundColor: tone === "primary" ? vars.accentColor : vars.secondaryBackgroundColor },
                style,
            ]}
        >
            {icon}
        </PressableScale>
    )
}

/** Rounded-square icon on one of the garden tints (drawer rows, list badges). */
export function TintBadge({ Icon, tint, size = 36 }: { Icon: LucideIcon; tint: TintKey; size?: number }) {
    const { vars } = useThemes()

    return (
        <View
            style={{
                width: size,
                height: size,
                borderRadius: size * 0.34,
                borderCurve: "continuous",
                backgroundColor: vars.tints[tint],
                alignItems: "center",
                justifyContent: "center",
            }}
        >
            <Icon size={size * 0.5} color={vars.dots[tint]} strokeWidth={2.3} />
        </View>
    )
}

/** Chip: a quiet pill that turns ink when selected. */
export function Chip({
    label,
    active,
    onPress,
    style,
}: {
    label: string
    active?: boolean
    onPress?: () => void
    style?: StyleProp<ViewStyle>
}) {
    const { vars } = useThemes()

    return (
        <PressableScale
            onPress={onPress}
            accessibilityRole="button"
            accessibilityState={{ selected: !!active }}
            style={[styles.chip, { backgroundColor: active ? vars.textColor : vars.secondaryBackgroundColor }, style]}
        >
            <Text style={[styles.chipText, { color: active ? vars.backgroundColor : vars.secondaryTextColor }]}>
                {label}
            </Text>
        </PressableScale>
    )
}

/** The mascot plus a short message: every empty, waiting or welcome state uses this. */
export function EmptyState({
    mood = "wave",
    title,
    body,
    action,
    onAction,
    tint,
    style,
    children,
}: {
    mood?: MascotMood
    title: string
    body?: string
    action?: string
    onAction?: () => void
    tint?: TintKey
    style?: StyleProp<ViewStyle>
    children?: ReactNode
}) {
    const { vars } = useThemes()

    return (
        <Card tint={tint} style={[styles.empty, style]}>
            <Mascot mood={mood} size={104} />
            <DisplayText style={styles.emptyTitle}>{title}</DisplayText>
            {body ? <Text style={[styles.emptyBody, { color: vars.secondaryTextColor }]}>{body}</Text> : null}
            {children}
            {action && onAction ? <PillButton label={action} onPress={onAction} style={styles.emptyAction} /> : null}
        </Card>
    )
}

/** Hairline between rows inside one card. */
export function RowDivider({ inset = 0 }: { inset?: number }) {
    const { vars } = useThemes()
    return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: vars.borderColor, marginLeft: inset }} />
}

const styles = StyleSheet.create({
    card: {
        borderRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
        padding: 18,
    },
    eyebrow: {
        fontSize: 15,
        fontWeight: "600",
        marginBottom: 2,
    },
    screenTitle: {
        fontFamily: DISPLAY_FONT,
        fontSize: 32,
        fontWeight: "800",
        letterSpacing: -0.6,
    },
    sectionRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: SPACING.s,
    },
    sectionTitle: {
        fontFamily: DISPLAY_FONT,
        fontSize: 20,
        fontWeight: "700",
        letterSpacing: -0.2,
    },
    sectionAction: {
        minHeight: 44,
        justifyContent: "center",
    },
    sectionActionText: {
        fontSize: 15,
        fontWeight: "600",
    },
    display: {
        fontFamily: DISPLAY_FONT,
        fontWeight: "700",
    },
    pill: {
        minHeight: SHEET_CTA_HEIGHT,
        borderRadius: BORDER_RADIUS_FULL,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        paddingHorizontal: SPACING.l,
    },
    pillLabel: {
        fontFamily: DISPLAY_FONT,
        fontWeight: "700",
        fontSize: 17,
    },
    chip: {
        minHeight: 38,
        paddingHorizontal: 16,
        borderRadius: BORDER_RADIUS_FULL,
        alignItems: "center",
        justifyContent: "center",
    },
    chipText: {
        fontWeight: "600",
        fontSize: 14,
    },
    empty: {
        alignItems: "center",
        paddingVertical: SPACING.xl,
        paddingHorizontal: SPACING.xl,
    },
    emptyTitle: {
        fontSize: 20,
        textAlign: "center",
        marginTop: SPACING.m,
    },
    emptyBody: {
        fontSize: 15,
        lineHeight: 21,
        textAlign: "center",
        marginTop: 6,
    },
    emptyAction: {
        alignSelf: "stretch",
        marginTop: SPACING.l,
    },
})
