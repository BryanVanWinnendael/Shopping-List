import { StyleSheet, Text } from "react-native"
import Animated, { FadeIn, FadeOut } from "react-native-reanimated"
import { BORDER_RADIUS_FULL, DISPLAY_FONT } from "@/theme/tokens"
import useThemes from "@/theme/useThemes"

type Props = {
    count: number
    /** The ring around the badge; the color of what is behind it. */
    borderColor: string
}

/** How many filters are on, on the corner of a floating button. Nothing for 0. */
export default function CountBadge({ count, borderColor }: Props) {
    const { vars } = useThemes()
    if (!count) return null

    return (
        <Animated.View
            pointerEvents="none"
            entering={FadeIn.duration(120)}
            exiting={FadeOut.duration(120)}
            style={[styles.badge, { backgroundColor: vars.accentColor, borderColor }]}
        >
            <Text style={[styles.text, { color: vars.onAccentColor }]}>{count}</Text>
        </Animated.View>
    )
}

const styles = StyleSheet.create({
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
    text: {
        fontFamily: DISPLAY_FONT,
        fontSize: 12,
        fontWeight: "700",
    },
})
