import { useCallback, useEffect } from "react"
import { StyleSheet, Text, useWindowDimensions, View } from "react-native"
import LiquidGlassView from "@/components/native/liquidGlassView"
import { ChevronDown, ListFilter } from "lucide-react-native"
import Animated, {
    Easing,
    FadeIn,
    FadeOut,
    useAnimatedStyle,
    useReducedMotion,
    useSharedValue,
    withSpring,
    withTiming,
} from "react-native-reanimated"
import { PressableScale } from "pressto"

import { useRecipesFilter } from "@/hooks/recipes/useRecipesFilter"
import { useRecipesStore } from "@/stores/useRecipesStore"
import useThemes from "@/hooks/themes/useThemes"
import {
    BORDER_RADIUS_FULL,
    DISPLAY_FONT,
    DOCK_BOTTOM,
    DOCK_GAP,
    DOCK_SIDE,
    FAB_ICON_SIZE,
    FAB_SIZE,
} from "@/lib/theme"

type Props = {
    onPress: () => void
    onExpandedChange: (expanded: boolean) => void
    expanded: boolean
    setExpanded: (expanded: boolean) => void
}

// Horizontal space taken once expanded: left margin + search circle + gap on the
// left of this bar, and the create FAB + gap on its right.
const RESERVED = DOCK_SIDE * 2 + FAB_SIZE * 2 + DOCK_GAP * 2
const MIN_EXPANDED_WIDTH = 160
const INNER_ICON_SIZE = FAB_SIZE - 10

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1)
const SPRING = { duration: 300, dampingRatio: 0.8 }

export default function BottomSheetButton({ onPress, onExpandedChange, expanded, setExpanded }: Props) {
    const { vars } = useThemes()
    const { states } = useRecipesFilter()
    const { setFilter } = useRecipesStore()
    const { width } = useWindowDimensions()
    const reduceMotion = useReducedMotion()

    const expandedWidth = Math.max(MIN_EXPANDED_WIDTH, width - RESERVED)

    const barWidth = useSharedValue(FAB_SIZE)

    const animatedStyle = useAnimatedStyle(() => ({
        width: barWidth.get(),
    }))

    const toggle = useCallback(() => {
        const nextExpanded = !expanded

        setExpanded(nextExpanded)
        onExpandedChange(nextExpanded)
    }, [expanded, setExpanded, onExpandedChange])

    useEffect(() => {
        if (expanded) {
            barWidth.set(reduceMotion ? expandedWidth : withSpring(expandedWidth, SPRING))

            setFilter(true)
        } else {
            barWidth.set(reduceMotion ? FAB_SIZE : withTiming(FAB_SIZE, { duration: 220, easing: EASE_OUT }))

            setFilter(false)
        }
    }, [expanded, expandedWidth, setFilter, barWidth, reduceMotion])

    return (
        <Animated.View style={[styles.container, animatedStyle]}>
            <LiquidGlassView style={styles.surface} isInteractive>
                {/* Clipping lives on an inner view so the surface keeps its shadow. */}
                <View style={styles.clip}>
                    <PressableScale
                        onPress={toggle}
                        accessibilityRole="button"
                        accessibilityLabel={expanded ? "Hide filters" : "Show filters"}
                        style={[styles.toggle, { paddingHorizontal: expanded ? 5 : 0 }]}
                    >
                        {expanded && (
                            <PressableScale
                                onPress={onPress}
                                accessibilityRole="button"
                                accessibilityLabel={`Filtered by ${states.label}. Edit filters`}
                                style={styles.labelButton}
                            >
                                <Text
                                    style={[styles.filteredBy, { color: vars.secondaryTextColor }]}
                                    numberOfLines={1}
                                    ellipsizeMode="tail"
                                >
                                    Filtered by
                                </Text>

                                <View style={styles.labelRow}>
                                    <Text
                                        style={[styles.labelText, { color: vars.textColor }]}
                                        numberOfLines={1}
                                        ellipsizeMode="tail"
                                    >
                                        {states.label}
                                    </Text>

                                    <ChevronDown color={vars.secondaryTextColor} size={16} strokeWidth={2.5} />
                                </View>
                            </PressableScale>
                        )}

                        <View
                            style={[
                                styles.iconWrapper,
                                expanded
                                    ? {
                                          width: INNER_ICON_SIZE,
                                          height: INNER_ICON_SIZE,
                                          backgroundColor: vars.accentColor,
                                      }
                                    : { width: FAB_SIZE, height: FAB_SIZE },
                            ]}
                        >
                            <ListFilter
                                size={FAB_ICON_SIZE}
                                strokeWidth={2.2}
                                color={expanded ? vars.onAccentColor : vars.textColor}
                            />
                        </View>
                    </PressableScale>
                </View>
            </LiquidGlassView>

            {!expanded && states.count > 0 && (
                <Animated.View
                    entering={FadeIn.duration(120)}
                    exiting={FadeOut.duration(120)}
                    style={[styles.badge, { backgroundColor: vars.accentColor, borderColor: vars.backgroundColor }]}
                >
                    <Text style={[styles.badgeText, { color: vars.onAccentColor }]}>{states.count}</Text>
                </Animated.View>
            )}
        </Animated.View>
    )
}

const styles = StyleSheet.create({
    container: {
        position: "absolute",
        bottom: DOCK_BOTTOM,
        right: DOCK_SIDE + FAB_SIZE + DOCK_GAP,
        height: FAB_SIZE,
        zIndex: 1,
    },
    surface: {
        height: FAB_SIZE,
        width: "100%",
        borderRadius: BORDER_RADIUS_FULL,
    },
    clip: {
        flex: 1,
        borderRadius: BORDER_RADIUS_FULL,
        overflow: "hidden",
    },
    toggle: {
        height: FAB_SIZE,
        width: "100%",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "flex-end",
    },
    labelButton: {
        flex: 1,
        paddingHorizontal: 14,
        justifyContent: "center",
    },
    filteredBy: {
        fontSize: 12,
        fontWeight: "500",
    },
    labelRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 2,
        width: "100%",
    },
    labelText: {
        flexShrink: 1,
        fontFamily: DISPLAY_FONT,
        fontSize: 15,
        fontWeight: "700",
    },
    iconWrapper: {
        justifyContent: "center",
        alignItems: "center",
        borderRadius: BORDER_RADIUS_FULL,
    },
    badge: {
        position: "absolute",
        top: -4,
        right: -4,
        minWidth: 22,
        height: 22,
        borderRadius: BORDER_RADIUS_FULL,
        borderWidth: 2,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 5,
    },
    badgeText: {
        fontFamily: DISPLAY_FONT,
        fontSize: 12,
        fontWeight: "700",
    },
})
