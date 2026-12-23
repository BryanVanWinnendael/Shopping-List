import { ReactNode, useEffect } from "react"
import { StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from "react-native"
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated"
import { PressableScale } from "pressto"
import { ChevronDown } from "lucide-react-native"
import useThemes from "@/hooks/themes/useThemes"
import { DISPLAY_FONT, SPACING } from "@/lib/theme"

type Props = {
    expanded: boolean
    children: ReactNode
    duration?: number
    style?: StyleProp<ViewStyle>
    /** Style for the measured content (defaults to 20pt of bottom breathing room). */
    contentStyle?: StyleProp<ViewStyle>
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1)
const TURN_SPRING = { duration: 300, dampingRatio: 0.8 }

export default function Accordion({ expanded, children, duration = 250, style, contentStyle }: Props) {
    const contentHeight = useSharedValue(0)
    // 0 = closed, 1 = open. Animated once per toggle; content resizes follow
    // immediately instead of restarting a timing animation.
    const progress = useSharedValue(expanded ? 1 : 0)

    useEffect(() => {
        progress.set(withTiming(expanded ? 1 : 0, { duration, easing: EASE_OUT }))
    }, [expanded, duration, progress])

    // Height is a layout prop, but an accordion has to push the content below it.
    const animatedStyle = useAnimatedStyle(() => ({
        height: contentHeight.get() * progress.get(),
        opacity: Math.min(1, progress.get() * 1.5),
    }))

    return (
        <Animated.View style={[animatedStyle, styles.hidden, style]}>
            <View
                style={[styles.content, contentStyle]}
                onLayout={(e) => {
                    contentHeight.set(e.nativeEvent.layout.height)
                }}
            >
                {children}
            </View>
        </Animated.View>
    )
}

/** Chevron that turns to point up while its accordion is open. */
export function AccordionChevron({ expanded, size = 20, color }: { expanded: boolean; size?: number; color?: string }) {
    const { vars } = useThemes()
    const turn = useSharedValue(expanded ? 1 : 0)

    useEffect(() => {
        turn.set(withSpring(expanded ? 1 : 0, TURN_SPRING))
    }, [expanded, turn])

    const style = useAnimatedStyle(() => ({
        transform: [{ rotate: `${turn.get() * 180}deg` }],
    }))

    return (
        <Animated.View style={style}>
            <ChevronDown size={size} color={color ?? vars.secondaryTextColor} strokeWidth={2.4} />
        </Animated.View>
    )
}

/** Tappable accordion header: rounded title, optional muted line and leading/trailing bits, and a turning chevron. */
export function AccordionHeader({
    title,
    subtitle,
    expanded,
    onPress,
    left,
    right,
    titleStyle,
}: {
    title: string
    subtitle?: ReactNode
    expanded: boolean
    onPress: () => void
    left?: ReactNode
    right?: ReactNode
    titleStyle?: StyleProp<TextStyle>
}) {
    const { vars } = useThemes()

    return (
        <PressableScale
            onPress={onPress}
            accessibilityRole="button"
            accessibilityState={{ expanded }}
            style={styles.header}
        >
            <View style={styles.headerRow}>
                {left}
                <Text numberOfLines={1} style={[styles.title, { color: vars.textColor }, titleStyle]}>
                    {title}
                </Text>
                {right}
                <AccordionChevron expanded={expanded} />
            </View>
            {subtitle ? <View style={styles.subtitle}>{subtitle}</View> : null}
        </PressableScale>
    )
}

const styles = StyleSheet.create({
    hidden: {
        overflow: "hidden",
    },
    content: {
        position: "absolute",
        width: "100%",
        paddingBottom: 20,
    },
    header: {
        minHeight: 44,
        justifyContent: "center",
    },
    headerRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.s,
    },
    title: {
        flex: 1,
        minWidth: 0,
        fontFamily: DISPLAY_FONT,
        fontSize: 17,
        fontWeight: "700",
    },
    subtitle: {
        marginTop: 6,
    },
})
