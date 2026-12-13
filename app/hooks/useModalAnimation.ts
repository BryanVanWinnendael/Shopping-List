import { useCallback, useState } from "react"
import { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated"

const START_SCALE = 0.94
const POP_SPRING = { duration: 300, dampingRatio: 0.8 }

/*
 * Open/close state + pop-in for the centered settings modals.
 *
 * Pair with <Modal animationType="fade">: the native fade handles the backdrop
 * in and out, and this only scales the card (no opacity on the glass card).
 * Closing is immediate, so there is no timer that could close a modal that
 * was reopened right away. Reanimated skips the spring when Reduce Motion is on.
 */
export function useModalAnimation() {
    const [visible, setVisible] = useState(false)
    const scale = useSharedValue(START_SCALE)

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.get() }],
    }))

    const open = useCallback(() => {
        scale.set(START_SCALE)
        setVisible(true)
        scale.set(withSpring(1, POP_SPRING))
    }, [scale])

    const close = useCallback(() => setVisible(false), [])

    return { visible, open, close, animatedStyle }
}
