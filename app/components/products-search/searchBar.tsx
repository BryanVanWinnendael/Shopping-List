import Animated, {
    Easing,
    FadeIn,
    FadeOut,
    useAnimatedStyle,
    useSharedValue,
    withSequence,
    withTiming,
} from "react-native-reanimated"
import { StyleSheet, TextInput } from "react-native"
import { Search, X } from "lucide-react-native"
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
    DOCK_SIDE,
    SEARCH_BAR_RIGHT,
} from "@/lib/theme"

type Props = {
    value: string
    updateQuery: (text: string) => void
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1)
const SEARCH_ICON_SIZE = 20

export function SearchBar({ value, updateQuery }: Props) {
    const { vars, appearance } = useThemes()

    const scale = useSharedValue(1)

    const handleFocus = () => {
        scale.set(
            withSequence(
                withTiming(1.02, { duration: 120, easing: EASE_OUT }),
                withTiming(1, { duration: 180, easing: EASE_OUT })
            )
        )
    }

    const clear = () => updateQuery("")

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.get() }],
    }))

    return (
        <Animated.View style={[styles.container, animatedStyle]}>
            <LiquidGlassView style={styles.bar} isInteractive>
                <Search size={SEARCH_ICON_SIZE} strokeWidth={2.2} color={vars.secondaryTextColor} />
                <TextInput
                    value={value}
                    onChangeText={updateQuery}
                    onFocus={handleFocus}
                    placeholder="Search products"
                    placeholderTextColor={vars.secondaryTextColor}
                    returnKeyType="search"
                    selectionColor={vars.accentColor}
                    style={[styles.input, { color: vars.textColor }]}
                    keyboardAppearance={appearance}
                />
                {value.length > 0 && (
                    <Animated.View entering={FadeIn.duration(120)} exiting={FadeOut.duration(120)}>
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
        right: SEARCH_BAR_RIGHT,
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
