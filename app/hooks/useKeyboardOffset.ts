import { useEffect } from "react"
import { Dimensions, Keyboard, KeyboardEvent, Platform } from "react-native"
import { ReduceMotion, useSharedValue, withSpring } from "react-native-reanimated"

// The iOS keyboard moves on a critically damped spring; these values were fitted
// to a screen recording of it (stiffness = w * w, damping = 2 * w, with w = 24).
// Reduce Motion doesn't stop the keyboard from sliding, so it is ignored here too:
// whatever sits on the keyboard has to travel with it.
export const KEYBOARD_SPRING = {
    mass: 1,
    stiffness: 576,
    damping: 48,
    overshootClamping: true,
    reduceMotion: ReduceMotion.Never,
}

/** Calls back with the keyboard's top edge as it starts to open, and null as it starts to close. iOS only. */
export function subscribeToKeyboard(onChange: (screenY: number | null) => void) {
    // Android resizes the window itself.
    if (Platform.OS !== "ios") return () => {}

    const show = Keyboard.addListener("keyboardWillShow", ({ endCoordinates }: KeyboardEvent) =>
        // With "Prefer Cross-Fade Transitions" iOS reports an empty frame at 0.
        onChange(endCoordinates.screenY > 0 ? endCoordinates.screenY : null)
    )
    const hide = Keyboard.addListener("keyboardWillHide", () => onChange(null))

    return () => {
        show.remove()
        hide.remove()
    }
}

/**
 * How far the keyboard covers the screen, animated on the UI thread in step
 * with the keyboard. Nothing re-renders or lays out while it moves, unlike
 * React Native's KeyboardAvoidingView, whose layout animation only lands once
 * the keyboard is already up.
 */
export default function useKeyboardOffset() {
    const offset = useSharedValue(0)

    useEffect(
        () =>
            subscribeToKeyboard((screenY) => {
                const covered = screenY === null ? 0 : Math.max(Dimensions.get("window").height - screenY, 0)
                offset.set(withSpring(covered, KEYBOARD_SPRING))
            }),
        [offset]
    )

    return offset
}
