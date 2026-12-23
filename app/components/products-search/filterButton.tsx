import { PressableScale } from "pressto"
import useThemes from "@/hooks/themes/useThemes"
import { ListFilter } from "lucide-react-native"
import { StyleSheet, Text, View } from "react-native"
import { useEffect } from "react"
import Animated, {
    Easing,
    FadeIn,
    FadeOut,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from "react-native-reanimated"
import LiquidGlassView from "@/components/native/liquidGlassView"
import { BORDER_RADIUS_FULL, DISPLAY_FONT, DOCK_BOTTOM, DOCK_SIDE, FAB_ICON_SIZE, FAB_SIZE } from "@/lib/theme"

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1)

type Props = {
    open: () => void
    count?: number
    shifted?: boolean
}

export default function FilterButton({ open, count = 0, shifted }: Props) {
    const { vars } = useThemes()

    // One progress value driven from the prop; the style just maps it.
    const progress = useSharedValue(shifted ? 1 : 0)

    useEffect(() => {
        progress.set(withTiming(shifted ? 1 : 0, { duration: 200, easing: EASE_OUT }))
    }, [shifted, progress])

    const animatedStyle = useAnimatedStyle(() => {
        const p = progress.get()
        return {
            transform: [{ translateX: 8 * p }, { translateY: 6 * p }, { scale: 1 - 0.04 * p }],
        }
    })

    return (
        <View style={styles.wrapper}>
            <Animated.View style={animatedStyle}>
                <LiquidGlassView style={styles.surface} isInteractive>
                    <PressableScale
                        onPress={open}
                        accessibilityRole="button"
                        accessibilityLabel={count ? `Filter products, ${count} active` : "Filter products"}
                        style={styles.button}
                    >
                        <ListFilter size={FAB_ICON_SIZE - 2} strokeWidth={2.2} color={vars.textColor} />
                    </PressableScale>
                </LiquidGlassView>

                {count > 0 && (
                    <Animated.View
                        pointerEvents="none"
                        entering={FadeIn.duration(120)}
                        exiting={FadeOut.duration(120)}
                        style={[styles.badge, { backgroundColor: vars.accentColor, borderColor: vars.surfaceColor }]}
                    >
                        <Text style={[styles.badgeText, { color: vars.onAccentColor }]}>{count}</Text>
                    </Animated.View>
                )}
            </Animated.View>
        </View>
    )
}

const styles = StyleSheet.create({
    wrapper: {
        position: "absolute",
        bottom: DOCK_BOTTOM,
        right: DOCK_SIDE,
        zIndex: 1,
    },
    surface: {
        borderRadius: BORDER_RADIUS_FULL,
        width: FAB_SIZE,
        height: FAB_SIZE,
    },
    button: {
        height: FAB_SIZE,
        width: FAB_SIZE,
        alignItems: "center",
        justifyContent: "center",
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
