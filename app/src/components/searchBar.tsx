import { ActivityIndicator, StyleProp, StyleSheet, TextInput, View, ViewStyle } from "react-native"
import { Search, X } from "lucide-react-native"
import { PressableScale } from "pressto"
import Animated, {
    AnimatedStyle,
    Easing,
    FadeIn,
    FadeOut,
    useAnimatedStyle,
    useSharedValue,
    withSequence,
    withTiming,
} from "react-native-reanimated"
import LiquidGlassView from "@/components/liquidGlassView"
import {
    BAR_CLEAR_ICON_SIZE,
    BAR_FONT_SIZE,
    BAR_HEIGHT,
    BAR_PADDING_H,
    BORDER_RADIUS_FULL,
    DOCK_BOTTOM,
    DOCK_SIDE,
    FAB_SIZE,
    SEARCH_BAR_RIGHT,
} from "@/theme/tokens"
import useThemes from "@/theme/useThemes"

type Props = {
    value: string
    onChange: (text: string) => void
    placeholder: string
    /** Turns the magnifier into a spinner. */
    loading?: boolean
    onFocus?: () => void
    onBlur?: () => void
    /** Where the bar ends. Left out, it stops at the one floating button next to it. */
    style?: StyleProp<AnimatedStyle<StyleProp<ViewStyle>>>
    /** Shows only the magnifier; tapping it calls `onExpand`. */
    collapsed?: boolean
    onExpand?: () => void
    iconSize?: number
    clearSize?: number
    paddingRight?: number
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1)
const ICON_IN = FadeIn.duration(120)
const ICON_OUT = FadeOut.duration(120)

/** The search bar at the bottom of a screen. Goes inside a `KeyboardDock`. */
export default function SearchBar({
    value,
    onChange,
    placeholder,
    loading = false,
    onFocus,
    onBlur,
    style,
    collapsed = false,
    onExpand,
    iconSize = 20,
    clearSize = 28,
    paddingRight = 10,
}: Props) {
    const { vars, appearance } = useThemes()

    // A small pulse on focus.
    const scale = useSharedValue(1)
    const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }))

    const handleFocus = () => {
        scale.set(
            withSequence(
                withTiming(1.02, { duration: 120, easing: EASE_OUT }),
                withTiming(1, { duration: 180, easing: EASE_OUT })
            )
        )
        onFocus?.()
    }

    return (
        <Animated.View style={[styles.container, style ?? styles.besideButton, pulseStyle]}>
            <LiquidGlassView style={[styles.bar, collapsed ? styles.collapsedBar : { paddingRight }]}>
                {collapsed ? (
                    <PressableScale
                        onPress={onExpand}
                        hitSlop={10}
                        accessibilityRole="button"
                        accessibilityLabel={placeholder}
                        style={styles.expandButton}
                    >
                        <Search size={iconSize} strokeWidth={2.2} color={vars.textColor} />
                    </PressableScale>
                ) : (
                    <>
                        <View style={{ width: iconSize, height: iconSize }}>
                            {loading ? (
                                <Animated.View key="spinner" entering={ICON_IN} exiting={ICON_OUT} style={styles.icon}>
                                    <ActivityIndicator size="small" color={vars.accentColor} />
                                </Animated.View>
                            ) : (
                                <Animated.View key="search" entering={ICON_IN} exiting={ICON_OUT} style={styles.icon}>
                                    <Search size={iconSize} strokeWidth={2.2} color={vars.secondaryTextColor} />
                                </Animated.View>
                            )}
                        </View>

                        <TextInput
                            value={value}
                            onChangeText={onChange}
                            onFocus={handleFocus}
                            onBlur={onBlur}
                            placeholder={placeholder}
                            placeholderTextColor={vars.secondaryTextColor}
                            selectionColor={vars.accentColor}
                            returnKeyType="search"
                            accessibilityState={{ busy: loading }}
                            keyboardAppearance={appearance}
                            style={[styles.input, { color: vars.textColor }]}
                        />

                        {value.length > 0 && (
                            <Animated.View entering={FadeIn.duration(120)} exiting={FadeOut.duration(120)}>
                                <PressableScale
                                    onPress={() => onChange("")}
                                    hitSlop={10}
                                    accessibilityRole="button"
                                    accessibilityLabel="Clear search"
                                    style={[
                                        styles.clearButton,
                                        {
                                            width: clearSize,
                                            height: clearSize,
                                            backgroundColor: vars.secondaryBackgroundColor,
                                        },
                                    ]}
                                >
                                    <X
                                        size={BAR_CLEAR_ICON_SIZE - 4}
                                        strokeWidth={2.4}
                                        color={vars.secondaryTextColor}
                                    />
                                </PressableScale>
                            </Animated.View>
                        )}
                    </>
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
        zIndex: 10,
    },
    besideButton: {
        right: SEARCH_BAR_RIGHT,
    },
    bar: {
        flexDirection: "row",
        alignItems: "center",
        paddingLeft: BAR_PADDING_H,
        height: BAR_HEIGHT,
        borderRadius: BORDER_RADIUS_FULL,
    },
    collapsedBar: {
        justifyContent: "center",
        paddingLeft: 0,
    },
    expandButton: {
        width: FAB_SIZE,
        height: FAB_SIZE,
        justifyContent: "center",
        alignItems: "center",
    },
    icon: {
        ...StyleSheet.absoluteFill,
        alignItems: "center",
        justifyContent: "center",
    },
    input: {
        flex: 1,
        height: "100%",
        marginLeft: 10,
        fontSize: BAR_FONT_SIZE,
    },
    clearButton: {
        borderRadius: BORDER_RADIUS_FULL,
        alignItems: "center",
        justifyContent: "center",
        marginLeft: 6,
    },
})
