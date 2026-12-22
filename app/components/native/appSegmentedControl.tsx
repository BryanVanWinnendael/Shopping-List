import { useEffect, useState } from "react"
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from "react-native"
import Animated, {
    Easing,
    useAnimatedStyle,
    useReducedMotion,
    useSharedValue,
    withTiming,
} from "react-native-reanimated"
import useThemes from "@/hooks/themes/useThemes"
import { BORDER_RADIUS_FULL } from "@/lib/theme"

type Props = {
    values: string[]
    selectedIndex: number
    /** Kept for API compatibility with the native control; colours come from the theme. */
    appearance?: "light" | "dark"
    onChange: (index: number, value: string) => void
    style?: any
}

const TRACK_PADDING = 4
const SLIDE = { duration: 250, easing: Easing.bezier(0.23, 1, 0.32, 1) }

/**
 * Garden segmented control: a quiet pill track with a raised white thumb that
 * slides to the selected segment. Same props and onChange contract as the
 * native control it replaces (fires only when the selection changes).
 */
export default function AppSegmentedControl({ values, selectedIndex, onChange, style }: Props) {
    const { vars } = useThemes()
    const reduceMotion = useReducedMotion()

    const [trackWidth, setTrackWidth] = useState(0)
    const count = Math.max(values.length, 1)
    const segmentWidth = trackWidth > 0 ? (trackWidth - TRACK_PADDING * 2) / count : 0
    const safeIndex = Math.min(Math.max(selectedIndex, 0), count - 1)

    const offset = useSharedValue(0)
    const placed = useSharedValue(false)

    useEffect(() => {
        if (segmentWidth <= 0) return

        const target = safeIndex * segmentWidth

        // The first placement and Reduce Motion jump; later changes slide.
        if (!placed.get() || reduceMotion) {
            offset.set(target)
            placed.set(true)
            return
        }

        offset.set(withTiming(target, SLIDE))
    }, [safeIndex, segmentWidth, reduceMotion, offset, placed])

    const thumbStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: offset.get() }],
    }))

    const handleLayout = ({ nativeEvent }: LayoutChangeEvent) => setTrackWidth(nativeEvent.layout.width)

    return (
        <View
            accessibilityRole="tablist"
            onLayout={handleLayout}
            style={[styles.track, { backgroundColor: vars.secondaryBackgroundColor }, style]}
        >
            {segmentWidth > 0 && (
                <Animated.View
                    pointerEvents="none"
                    style={[
                        styles.thumb,
                        { width: segmentWidth, backgroundColor: vars.surfaceColor },
                        vars.cardShadow,
                        thumbStyle,
                    ]}
                />
            )}

            {values.map((value, index) => {
                const selected = index === safeIndex

                return (
                    <Pressable
                        key={value}
                        accessibilityRole="tab"
                        accessibilityState={{ selected }}
                        accessibilityLabel={value}
                        onPress={() => {
                            if (index !== safeIndex) onChange(index, value)
                        }}
                        style={styles.segment}
                    >
                        <Text
                            numberOfLines={1}
                            style={[styles.label, { color: selected ? vars.textColor : vars.secondaryTextColor }]}
                        >
                            {value}
                        </Text>
                    </Pressable>
                )
            })}
        </View>
    )
}

const styles = StyleSheet.create({
    track: {
        flexDirection: "row",
        minHeight: 40,
        padding: TRACK_PADDING,
        borderRadius: BORDER_RADIUS_FULL,
    },
    thumb: {
        position: "absolute",
        top: TRACK_PADDING,
        bottom: TRACK_PADDING,
        left: TRACK_PADDING,
        borderRadius: BORDER_RADIUS_FULL,
    },
    segment: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 8,
    },
    label: {
        fontSize: 15,
        fontWeight: "600",
    },
})
