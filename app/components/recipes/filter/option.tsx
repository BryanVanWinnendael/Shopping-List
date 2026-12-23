import { ReactNode, useEffect } from "react"
import { LayoutChangeEvent, StyleProp, StyleSheet, View, ViewStyle } from "react-native"
import Animated, {
    Easing,
    interpolateColor,
    useAnimatedStyle,
    useReducedMotion,
    useSharedValue,
    withTiming,
} from "react-native-reanimated"
import { PressableScale } from "pressto"
import useThemes from "@/hooks/themes/useThemes"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_M, SPACING } from "@/lib/theme"

const FADE = { duration: 180, easing: Easing.bezier(0.23, 1, 0.32, 1) }

type Props = {
    label: string
    active: boolean
    onPress: () => void
    /** Shown before the label, or above it in a tile. */
    leading?: ReactNode
    /** A tile stacks the leading part above the label; a pill puts them side by side. */
    shape?: "pill" | "tile"
    accessibilityLabel?: string
    onLayout?: (event: LayoutChangeEvent) => void
    style?: StyleProp<ViewStyle>
}

/** A filter choice that fades to ink when picked. Tapping it again takes it off. */
export default function Option({
    label,
    active,
    onPress,
    leading,
    shape = "pill",
    accessibilityLabel = label,
    onLayout,
    style,
}: Props) {
    const { vars } = useThemes()
    const reduceMotion = useReducedMotion()
    const progress = useSharedValue(active ? 1 : 0)

    useEffect(() => {
        const target = active ? 1 : 0
        progress.set(reduceMotion ? target : withTiming(target, FADE))
    }, [active, reduceMotion, progress])

    const inkStyle = useAnimatedStyle(() => ({ opacity: progress.get() }))
    const labelStyle = useAnimatedStyle(() => ({
        color: interpolateColor(progress.get(), [0, 1], [vars.textColor, vars.backgroundColor]),
    }))

    const corners = shape === "tile" ? styles.tileCorners : styles.pillCorners

    return (
        <View onLayout={onLayout} style={style}>
            <PressableScale
                onPress={onPress}
                accessibilityRole="button"
                accessibilityLabel={accessibilityLabel}
                accessibilityState={{ selected: active }}
                style={[styles.option, styles[shape], corners, { backgroundColor: vars.surfaceColor }, vars.cardShadow]}
            >
                <Animated.View
                    pointerEvents="none"
                    style={[StyleSheet.absoluteFill, corners, { backgroundColor: vars.textColor }, inkStyle]}
                />
                {leading}
                <Animated.Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                    style={[styles.label, labelStyle]}
                >
                    {label}
                </Animated.Text>
            </PressableScale>
        </View>
    )
}

const styles = StyleSheet.create({
    option: {
        flexGrow: 1,
        alignItems: "center",
        justifyContent: "center",
    },
    pill: {
        flexDirection: "row",
        minHeight: 44,
        gap: 6,
        paddingHorizontal: SPACING.m,
    },
    tile: {
        minHeight: 88,
        gap: SPACING.s,
        paddingHorizontal: 4,
    },
    pillCorners: {
        borderRadius: BORDER_RADIUS_FULL,
        borderCurve: "continuous",
    },
    tileCorners: {
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
    },
    label: {
        fontSize: 14,
        fontWeight: "600",
    },
})
