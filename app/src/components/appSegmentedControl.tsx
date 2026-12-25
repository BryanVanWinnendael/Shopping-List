import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native"
import Animated from "react-native-reanimated"
import { useSlidingThumb } from "@/hooks/useSlidingThumb"
import useThemes from "@/theme/useThemes"
import { BORDER_RADIUS_FULL } from "@/theme/tokens"

type Props = {
    values: string[]
    selectedIndex: number
    onChange: (index: number, value: string) => void
    style?: StyleProp<ViewStyle>
}

const TRACK_PADDING = 4
const SLIDE_DURATION = 250

/**
 * Garden segmented control: a quiet pill track with a raised white thumb that
 * slides to the selected segment. `onChange`
 * fires only when the selection changes.
 */
export default function AppSegmentedControl({ values, selectedIndex, onChange, style }: Props) {
    const { vars } = useThemes()
    const count = Math.max(values.length, 1)
    const safeIndex = Math.min(Math.max(selectedIndex, 0), count - 1)
    const { segmentWidth, thumbStyle, onTrackLayout } = useSlidingThumb({
        index: safeIndex,
        count,
        inset: TRACK_PADDING,
        duration: SLIDE_DURATION,
    })

    return (
        <View
            accessibilityRole="tablist"
            onLayout={onTrackLayout}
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
