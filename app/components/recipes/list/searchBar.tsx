import { useEffect } from "react"
import { StyleSheet, TextInput, useWindowDimensions } from "react-native"
import { Search, X } from "lucide-react-native"
import LiquidGlassView from "@/components/native/liquidGlassView"
import Animated, {
    Easing,
    FadeIn,
    FadeOut,
    useAnimatedStyle,
    useReducedMotion,
    useSharedValue,
    withSequence,
    withTiming,
} from "react-native-reanimated"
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
    FAB_ICON_SIZE,
    FAB_SIZE,
    SEARCH_BAR_RIGHT_DOUBLE,
} from "@/lib/theme"

type Props = {
    value: string
    updateQuery: (text: string) => void
    filterExpanded: boolean
    onSearchPress: () => void
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1)

// Collapsed to a single FAB-sized circle on the left, clear of the expanded
// filter bar (which stops DOCK_GAP short of it). Animating width instead of the
// right offset keeps the circle exactly FAB_SIZE on every screen width.
export function SearchBar({ value, updateQuery, filterExpanded, onSearchPress }: Props) {
    const { vars, appearance } = useThemes()
    const { width } = useWindowDimensions()
    const reduceMotion = useReducedMotion()

    const expandedWidth = width - SEARCH_BAR_RIGHT_DOUBLE - DOCK_SIDE

    const barWidth = useSharedValue(expandedWidth)
    const scale = useSharedValue(1)

    const handleFocus = () => {
        if (reduceMotion) return
        scale.set(
            withSequence(
                withTiming(1.02, { duration: 120, easing: EASE_OUT }),
                withTiming(1, { duration: 200, easing: EASE_OUT })
            )
        )
    }

    const containerStyle = useAnimatedStyle(() => ({
        width: barWidth.get(),
        transform: [{ scale: scale.get() }],
    }))

    useEffect(() => {
        const target = filterExpanded ? FAB_SIZE : expandedWidth
        barWidth.set(reduceMotion ? target : withTiming(target, { duration: 260, easing: EASE_OUT }))
    }, [filterExpanded, expandedWidth, barWidth, reduceMotion])

    return (
        <Animated.View style={[styles.container, containerStyle]}>
            <LiquidGlassView
                isInteractive
                style={[
                    styles.bar,
                    {
                        justifyContent: filterExpanded ? "center" : undefined,
                        paddingHorizontal: filterExpanded ? 0 : BAR_PADDING_H,
                    },
                ]}
            >
                <PressableScale
                    onPress={() => {
                        if (filterExpanded) {
                            onSearchPress()
                        }
                    }}
                    hitSlop={10}
                    accessibilityRole={filterExpanded ? "button" : undefined}
                    accessibilityLabel={filterExpanded ? "Search recipes" : undefined}
                    style={filterExpanded ? styles.iconButton : undefined}
                >
                    <Search
                        size={FAB_ICON_SIZE}
                        strokeWidth={2.2}
                        color={filterExpanded ? vars.textColor : vars.secondaryTextColor}
                    />
                </PressableScale>

                {!filterExpanded && (
                    <>
                        <TextInput
                            value={value}
                            onChangeText={updateQuery}
                            onFocus={handleFocus}
                            placeholder="Search recipes"
                            placeholderTextColor={vars.secondaryTextColor}
                            selectionColor={vars.accentColor}
                            returnKeyType="search"
                            style={[styles.input, { color: vars.textColor }]}
                            keyboardAppearance={appearance}
                        />

                        {value.length > 0 && (
                            <Animated.View entering={FadeIn.duration(120)} exiting={FadeOut.duration(120)}>
                                <PressableScale
                                    onPress={() => updateQuery("")}
                                    hitSlop={10}
                                    accessibilityRole="button"
                                    accessibilityLabel="Clear search"
                                    style={[styles.clearButton, { backgroundColor: vars.secondaryBackgroundColor }]}
                                >
                                    <X
                                        size={BAR_CLEAR_ICON_SIZE - 4}
                                        strokeWidth={2.6}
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
    bar: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: BAR_PADDING_H,
        height: BAR_HEIGHT,
        borderRadius: BORDER_RADIUS_FULL,
    },
    iconButton: {
        width: FAB_SIZE,
        height: FAB_SIZE,
        justifyContent: "center",
        alignItems: "center",
    },
    input: {
        flex: 1,
        marginLeft: 10,
        fontSize: BAR_FONT_SIZE,
    },
    clearButton: {
        width: 26,
        height: 26,
        borderRadius: BORDER_RADIUS_FULL,
        alignItems: "center",
        justifyContent: "center",
        marginLeft: 6,
    },
})
