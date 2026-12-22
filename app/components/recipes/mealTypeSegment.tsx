import { useEffect, useRef, useState } from "react"
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from "react-native"
import Animated, {
    Easing,
    useAnimatedStyle,
    useReducedMotion,
    useSharedValue,
    withTiming,
} from "react-native-reanimated"
import { MEAL_TYPES } from "@/lib/constants"
import useThemes from "@/hooks/themes/useThemes"
import { MealType } from "@/types/generated/models/meal_type"
import { BORDER_RADIUS_FULL } from "@/lib/theme"

type Props = {
    value: MealType
    onChange: (val: MealType) => void
}

const HEIGHT = 44
const INSET = 4
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1)

/**
 * Garden segmented control: a quiet pill track with a raised white thumb that
 * slides to the selected meal type. Reduce Motion makes the thumb jump.
 */
export default function MealTypeSegment({ value, onChange }: Props) {
    const { vars } = useThemes()
    const reduceMotion = useReducedMotion()

    const found = MEAL_TYPES.findIndex((type) => type.toLowerCase() === value.toLowerCase())
    const selectedIndex = found >= 0 ? found : 0

    const [trackWidth, setTrackWidth] = useState(0)
    const segmentWidth = trackWidth > 0 ? (trackWidth - INSET * 2) / MEAL_TYPES.length : 0

    const translateX = useSharedValue(0)
    const placed = useRef(false)

    useEffect(() => {
        if (!segmentWidth) return

        const target = selectedIndex * segmentWidth

        // First placement (and Reduce Motion) jumps; later changes slide.
        if (!placed.current || reduceMotion) {
            translateX.set(target)
            placed.current = true
            return
        }

        translateX.set(withTiming(target, { duration: 260, easing: EASE_OUT }))
    }, [selectedIndex, segmentWidth, reduceMotion, translateX])

    const thumbStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: translateX.get() }],
    }))

    const onLayout = (event: LayoutChangeEvent) => setTrackWidth(event.nativeEvent.layout.width)

    return (
        <View
            accessibilityRole="tablist"
            onLayout={onLayout}
            style={[styles.track, { backgroundColor: vars.secondaryBackgroundColor }]}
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

            {MEAL_TYPES.map((type, index) => {
                const selected = index === selectedIndex

                return (
                    <Pressable
                        key={type}
                        onPress={() => {
                            if (!selected) onChange(type)
                        }}
                        accessibilityRole="tab"
                        accessibilityState={{ selected }}
                        accessibilityLabel={type}
                        style={styles.segment}
                    >
                        <Text
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.8}
                            style={[
                                styles.label,
                                {
                                    color: selected ? vars.textColor : vars.secondaryTextColor,
                                    fontWeight: selected ? "700" : "600",
                                },
                            ]}
                        >
                            {type}
                        </Text>
                    </Pressable>
                )
            })}
        </View>
    )
}

const styles = StyleSheet.create({
    track: {
        width: "100%",
        height: HEIGHT,
        borderRadius: BORDER_RADIUS_FULL,
        padding: INSET,
        flexDirection: "row",
    },
    thumb: {
        position: "absolute",
        top: INSET,
        left: INSET,
        bottom: INSET,
        borderRadius: BORDER_RADIUS_FULL,
    },
    segment: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 2,
    },
    label: {
        fontSize: 13,
    },
})
