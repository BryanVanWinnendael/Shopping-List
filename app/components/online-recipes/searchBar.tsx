import { useEffect } from "react"
import { StyleSheet, TextInput } from "react-native"
import { Search, X } from "lucide-react-native"
import Animated, {
    Easing,
    FadeIn,
    FadeOut,
    useAnimatedStyle,
    useSharedValue,
    withSequence,
    withTiming,
} from "react-native-reanimated"
import LiquidGlassView from "@/components/native/liquidGlassView"
import { PressableScale } from "pressto"

import useThemes from "@/hooks/themes/useThemes"
import {
    BAR_CLEAR_ICON_SIZE,
    BAR_FONT_SIZE,
    BAR_HEIGHT,
    BAR_PADDING_H,
    BORDER_RADIUS_FULL,
    DOCK_BOTTOM,
    DOCK_GAP,
    DOCK_SIDE,
    FAB_SIZE,
} from "@/lib/theme"

type Props = {
    value: string
    onChange: (text: string) => void
    focused: boolean
    onFocus: () => void
    onBlur: () => void
}

const RIGHT_COLLAPSED = DOCK_SIDE + 110 + DOCK_GAP // leaves room for the expanded style button
const RIGHT_FOCUSED = DOCK_SIDE + FAB_SIZE + DOCK_GAP // the style button shrinks, so the bar can grow

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1)
const SEARCH_ICON_SIZE = 20

const CLEAR_FADE_IN = FadeIn.duration(120)
const CLEAR_FADE_OUT = FadeOut.duration(120)

export default function SearchBar({ value, onChange, focused, onFocus, onBlur }: Props) {
    const { vars, appearance } = useThemes()

    const scale = useSharedValue(1)
    const right = useSharedValue(focused ? RIGHT_FOCUSED : RIGHT_COLLAPSED)

    useEffect(() => {
        right.set(withTiming(focused ? RIGHT_FOCUSED : RIGHT_COLLAPSED, { duration: 250, easing: EASE_OUT }))

        if (focused) {
            scale.set(
                withSequence(
                    withTiming(1.02, { duration: 120, easing: EASE_OUT }),
                    withTiming(1, { duration: 180, easing: EASE_OUT })
                )
            )
        }
    }, [focused, right, scale])

    const animatedStyle = useAnimatedStyle(() => ({
        right: right.get(),
        transform: [{ scale: scale.get() }],
    }))

    const clear = () => onChange("")

    return (
        <Animated.View style={[styles.container, animatedStyle]}>
            <LiquidGlassView style={styles.bar} isInteractive>
                <Search size={SEARCH_ICON_SIZE} strokeWidth={2.2} color={vars.secondaryTextColor} />

                <TextInput
                    value={value}
                    onChangeText={onChange}
                    onFocus={onFocus}
                    onBlur={onBlur}
                    placeholder="Search recipes"
                    placeholderTextColor={vars.secondaryTextColor}
                    returnKeyType="search"
                    keyboardAppearance={appearance}
                    selectionColor={vars.accentColor}
                    style={[styles.input, { color: vars.textColor }]}
                />

                {value.length > 0 && (
                    <Animated.View entering={CLEAR_FADE_IN} exiting={CLEAR_FADE_OUT}>
                        <PressableScale
                            onPress={clear}
                            hitSlop={10}
                            accessibilityRole="button"
                            accessibilityLabel="Clear search"
                            style={[styles.clearButton, { backgroundColor: vars.secondaryBackgroundColor }]}
                        >
                            <X size={BAR_CLEAR_ICON_SIZE - 4} strokeWidth={2.4} color={vars.secondaryTextColor} />
                        </PressableScale>
                    </Animated.View>
                )}
            </LiquidGlassView>
        </Animated.View>
    )
}

const styles = StyleSheet.create({
    container: {
        position: "absolute",
        bottom: DOCK_BOTTOM,
        left: DOCK_SIDE,
        zIndex: 1,
    },
    bar: {
        flexDirection: "row",
        alignItems: "center",
        paddingLeft: BAR_PADDING_H,
        paddingRight: 10,
        height: BAR_HEIGHT,
        borderRadius: BORDER_RADIUS_FULL,
    },
    input: {
        flex: 1,
        height: "100%",
        marginLeft: 10,
        fontSize: BAR_FONT_SIZE,
    },
    clearButton: {
        width: 28,
        height: 28,
        borderRadius: BORDER_RADIUS_FULL,
        alignItems: "center",
        justifyContent: "center",
        marginLeft: 6,
    },
})
