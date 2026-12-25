import { useEffect, useState } from "react"
import { useDrawerProgress } from "expo-router/drawer"
import { useAnimatedReaction } from "react-native-reanimated"
import { scheduleOnRN } from "react-native-worklets"

// The last few pixels don't show, and a spring takes long to finish them.
const CLOSED = 0.01
// Longer than the drawer needs, for when it is held open.
const FALLBACK_MS = 1000

/**
 * True once the drawer has slid away after opening this screen, and from then
 * on. Building a heavy screen takes frames away from that slide, so show a
 * placeholder until then.
 */
export function useDrawerSettled() {
    const progress = useDrawerProgress()
    const [settled, setSettled] = useState(false)

    useAnimatedReaction(
        () => progress.get() < CLOSED,
        (closed, wasClosed) => {
            if (closed && !wasClosed) scheduleOnRN(setSettled, true)
        }
    )

    useEffect(() => {
        const timer = setTimeout(() => setSettled(true), FALLBACK_MS)
        return () => clearTimeout(timer)
    }, [])

    return settled
}
