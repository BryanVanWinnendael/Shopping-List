import { ReactNode } from "react"
import { StyleProp, StyleSheet, ViewStyle } from "react-native"
import Animated, { useAnimatedStyle } from "react-native-reanimated"
import useKeyboardOffset from "@/hooks/useKeyboardOffset"

type Props = {
    children: ReactNode
    /** Replaces the default full-screen overlay. */
    style?: StyleProp<ViewStyle>
}

/**
 * Holds a screen's bottom dock (search bar, composer, FABs) and rides up with
 * the keyboard. It only moves the dock, so the list behind it needs
 * `automaticallyAdjustKeyboardInsets` to keep its last rows reachable.
 */
export default function KeyboardDock({ children, style = styles.overlay }: Props) {
    const offset = useKeyboardOffset()

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: -offset.get() }],
    }))

    return (
        <Animated.View pointerEvents="box-none" style={[style, animatedStyle]}>
            {children}
        </Animated.View>
    )
}

const styles = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFill,
        zIndex: 1,
    },
})
