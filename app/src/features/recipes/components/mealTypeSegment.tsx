import { Pressable, StyleSheet, Text, View } from "react-native"
import Animated from "react-native-reanimated"
import { useSlidingThumb } from "@/hooks/useSlidingThumb"
import useThemes from "@/theme/useThemes"
import { MealType } from "@/types/generated/models/meal_type"
import { BORDER_RADIUS_FULL } from "@/theme/tokens"
import { MEAL_TYPES } from "@/features/recipes/constants"

type Props = {
    value: MealType
    onChange: (val: MealType) => void
}

const HEIGHT = 44
const INSET = 4
const SLIDE_DURATION = 260

/**
 * Garden segmented control: a quiet pill track with a raised white thumb that
 * slides to the selected meal type. Reduce Motion makes the thumb jump.
 */
export default function MealTypeSegment({ value, onChange }: Props) {
    const { vars } = useThemes()

    const found = MEAL_TYPES.findIndex((type) => type.toLowerCase() === value.toLowerCase())
    const selectedIndex = found >= 0 ? found : 0

    const { segmentWidth, thumbStyle, onTrackLayout } = useSlidingThumb({
        index: selectedIndex,
        count: MEAL_TYPES.length,
        inset: INSET,
        duration: SLIDE_DURATION,
    })

    return (
        <View
            accessibilityRole="tablist"
            onLayout={onTrackLayout}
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
