import { useEffect, useRef } from "react"
import { StyleSheet, View } from "react-native"
import { PressableScale } from "pressto"
import Animated, {
    Easing,
    FadeIn,
    FadeOut,
    useAnimatedStyle,
    useSharedValue,
    withSequence,
    withSpring,
    withTiming,
} from "react-native-reanimated"
import LiquidGlassView from "@/components/liquidGlassView"
import { Grid2X2, List } from "lucide-react-native"

import useThemes from "@/theme/useThemes"
import { BORDER_RADIUS_FULL, DOCK_BOTTOM, DOCK_SIDE, FAB_ICON_SIZE, FAB_SIZE } from "@/theme/tokens"

type Style = "grid" | "list"

type Props = {
    value: Style
    setStyle: (val: Style) => void
    collapsed: boolean
}

const OPTIONS: Style[] = ["grid", "list"]

const ICONS = {
    grid: Grid2X2,
    list: List,
}

/** The search bar next to it leaves this much room. */
export const STYLE_BUTTON_WIDTH = 110
const COLLAPSED_WIDTH = FAB_SIZE
const SEGMENT_WIDTH = STYLE_BUTTON_WIDTH / OPTIONS.length
const THUMB_INSET = 5
const ICON_SIZE = FAB_ICON_SIZE - 2

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1)
const THUMB_SPRING = { duration: 300, dampingRatio: 0.8 }

const CONTENT_FADE_IN = FadeIn.duration(150)
const CONTENT_FADE_OUT = FadeOut.duration(150)

export default function StyleButton({ value, setStyle, collapsed }: Props) {
    const { vars } = useThemes()

    const selectedIndex = OPTIONS.indexOf(value)

    // Start from the current state, so nothing animates on mount.
    const translateX = useSharedValue(SEGMENT_WIDTH * selectedIndex)
    const width = useSharedValue(collapsed ? COLLAPSED_WIDTH : STYLE_BUTTON_WIDTH)
    const scale = useSharedValue(1)

    const prevValue = useRef(value)

    const pulse = (inDuration: number, outDuration: number) => {
        scale.set(
            withSequence(
                withTiming(1.03, { duration: inDuration, easing: EASE_OUT }),
                withTiming(1, { duration: outDuration, easing: EASE_OUT })
            )
        )
    }

    useEffect(() => {
        translateX.set(withSpring(SEGMENT_WIDTH * selectedIndex, THUMB_SPRING))
    }, [selectedIndex, translateX])

    // The pulse is made of shared values only, which never change.
    /* eslint-disable react-hooks/exhaustive-deps */
    useEffect(() => {
        width.set(withTiming(collapsed ? COLLAPSED_WIDTH : STYLE_BUTTON_WIDTH, { duration: 250, easing: EASE_OUT }))

        if (collapsed) pulse(120, 180)
    }, [collapsed, width])

    useEffect(() => {
        if (prevValue.current === value) return

        prevValue.current = value
        pulse(100, 150)
    }, [value])
    /* eslint-enable react-hooks/exhaustive-deps */

    const containerStyle = useAnimatedStyle(() => ({
        width: width.get(),
        transform: [{ scale: scale.get() }],
    }))

    const indicatorStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: translateX.get() }],
    }))

    const ActiveIcon = ICONS[value]

    return (
        <View style={styles.wrapper}>
            <Animated.View style={containerStyle}>
                {/* The surface carries the shadow; the inner view clips while the width animates. */}
                <LiquidGlassView style={styles.surface}>
                    <View style={styles.clip}>
                        {collapsed ? (
                            <Animated.View
                                key="collapsed"
                                entering={CONTENT_FADE_IN}
                                exiting={CONTENT_FADE_OUT}
                                style={styles.activeIconContainer}
                            >
                                <ActiveIcon size={ICON_SIZE} strokeWidth={2.2} color={vars.textColor} />
                            </Animated.View>
                        ) : (
                            <Animated.View
                                key="expanded"
                                entering={CONTENT_FADE_IN}
                                exiting={CONTENT_FADE_OUT}
                                style={styles.expandedContent}
                            >
                                <Animated.View
                                    style={[
                                        styles.indicator,
                                        { backgroundColor: vars.secondaryBackgroundColor },
                                        indicatorStyle,
                                    ]}
                                />

                                {OPTIONS.map((option) => {
                                    const Icon = ICONS[option]
                                    const selected = option === value

                                    return (
                                        <PressableScale
                                            key={option}
                                            onPress={() => setStyle(option)}
                                            accessibilityRole="button"
                                            accessibilityLabel={`${option} view`}
                                            accessibilityState={{ selected }}
                                            style={styles.button}
                                        >
                                            <Icon
                                                size={ICON_SIZE}
                                                strokeWidth={2.2}
                                                color={selected ? vars.textColor : vars.secondaryTextColor}
                                            />
                                        </PressableScale>
                                    )
                                })}
                            </Animated.View>
                        )}
                    </View>
                </LiquidGlassView>
            </Animated.View>
        </View>
    )
}

const styles = StyleSheet.create({
    wrapper: {
        position: "absolute",
        bottom: DOCK_BOTTOM,
        right: DOCK_SIDE,
    },
    surface: {
        borderRadius: BORDER_RADIUS_FULL,
        height: FAB_SIZE,
    },
    clip: {
        flex: 1,
        flexDirection: "row",
        borderRadius: BORDER_RADIUS_FULL,
        overflow: "hidden",
    },
    expandedContent: {
        flex: 1,
        flexDirection: "row",
        height: "100%",
    },
    indicator: {
        position: "absolute",
        left: THUMB_INSET,
        top: THUMB_INSET,
        bottom: THUMB_INSET,
        width: SEGMENT_WIDTH - THUMB_INSET * 2,
        borderRadius: BORDER_RADIUS_FULL,
    },
    button: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        zIndex: 1,
    },
    activeIconContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
})
