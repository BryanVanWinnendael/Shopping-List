import { useEffect } from "react"
import { StyleSheet } from "react-native"
import { useIsFocused } from "expo-router"
import { useDrawerProgress } from "expo-router/drawer"
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated"
import { MOTION } from "@/theme/tokens"
import useThemes from "@/theme/useThemes"

/**
 * Fades a screen in when it is picked from the menu. It is a cover that fades
 * out, not the screen that fades in: see-through glass loses its blur.
 */
export default function SceneFade() {
    const { vars } = useThemes()
    const isFocused = useIsFocused()
    const drawerProgress = useDrawerProgress()
    // The first screen of the app is just there.
    const opacity = useSharedValue(drawerProgress.get() > 0 ? 1 : 0)

    useEffect(() => {
        // Covered again as soon as it is left, ready for the next time.
        opacity.set(isFocused ? withTiming(0, { duration: MOTION.state }) : 1)
    }, [isFocused, opacity])

    const coverStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }))

    return (
        <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { backgroundColor: vars.backgroundColor }, coverStyle]}
        />
    )
}
