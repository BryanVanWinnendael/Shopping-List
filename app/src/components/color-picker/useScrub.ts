import { LayoutChangeEvent } from "react-native"
import { Gesture } from "react-native-gesture-handler"
import {
    interpolate,
    SharedValue,
    useAnimatedReaction,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
    withTiming,
} from "react-native-reanimated"
import { clamp01 } from "@/theme/color"

export const THUMB_SIZE = 32
const RADIUS = THUMB_SIZE / 2

const CATCH_UP = { duration: 160 }
const LIFT_SPRING = { duration: 300, dampingRatio: 0.8 }

type Options = {
    /** Position across, from 0 to 1. */
    x: SharedValue<number>
    /** Position down, from 0 to 1. */
    y: SharedValue<number>
    /** Worklets. `onEnd` gets the place the thumb settles in. */
    onStart: () => void
    onEnd: (x: number, y: number) => void
}

/**
 * Drags a thumb over a surface, on the UI thread. Touching anywhere picks the
 * thumb up: it glides to the finger while already following it, so there is no
 * jump and no lag.
 */
export default function useScrub({ x, y, onStart, onEnd }: Options) {
    const width = useSharedValue(0)
    const height = useSharedValue(0)

    const active = useSharedValue(false)
    const fingerX = useSharedValue(0)
    const fingerY = useSharedValue(0)
    // Where the thumb was when touched, seen from the finger. Shrinks to nothing with `gap`.
    const offsetX = useSharedValue(0)
    const offsetY = useSharedValue(0)
    const gap = useSharedValue(0)
    const lift = useSharedValue(0)

    const track = (touchX: number, touchY: number) => {
        "worklet"
        // The thumb stays inside the surface, so its travel is one thumb shorter.
        const travelX = width.get() - THUMB_SIZE
        const travelY = height.get() - THUMB_SIZE
        fingerX.set(travelX > 0 ? clamp01((touchX - RADIUS) / travelX) : 0)
        fingerY.set(travelY > 0 ? clamp01((touchY - RADIUS) / travelY) : 0)
    }

    const gesture = Gesture.Pan()
        .minDistance(0)
        .maxPointers(1)
        .onBegin((event) => {
            track(event.x, event.y)
            offsetX.set(x.get() - fingerX.get())
            offsetY.set(y.get() - fingerY.get())
            gap.set(1)
            gap.set(withTiming(0, CATCH_UP))
            lift.set(withSpring(1, LIFT_SPRING))
            active.set(true)
            onStart()
        })
        .onUpdate((event) => track(event.x, event.y))
        .onFinalize(() => {
            if (!active.get()) return

            active.set(false)
            lift.set(withSpring(0, LIFT_SPRING))
            // A quick tap lets go before the thumb has arrived.
            x.set(withTiming(fingerX.get(), CATCH_UP))
            y.set(withTiming(fingerY.get(), CATCH_UP))
            onEnd(fingerX.get(), fingerY.get())
        })

    useAnimatedReaction(
        () =>
            active.get()
                ? {
                      x: fingerX.get() + offsetX.get() * gap.get(),
                      y: fingerY.get() + offsetY.get() * gap.get(),
                  }
                : null,
        (position) => {
            if (!position) return
            // Moving fast while the thumb still catches up would carry it past the edge.
            x.set(clamp01(position.x))
            y.set(clamp01(position.y))
        }
    )

    const thumbStyle = useAnimatedStyle(() => ({
        // Hidden until the surface is measured, so the thumb never flashes in the corner.
        opacity: width.get() > 0 ? 1 : 0,
        transform: [
            { translateX: x.get() * Math.max(width.get() - THUMB_SIZE, 0) },
            { translateY: y.get() * Math.max(height.get() - THUMB_SIZE, 0) },
            { scale: interpolate(lift.get(), [0, 1], [1, 1.25]) },
        ],
    }))

    const onLayout = (event: LayoutChangeEvent) => {
        width.set(event.nativeEvent.layout.width)
        height.set(event.nativeEvent.layout.height)
    }

    return { gesture, thumbStyle, onLayout }
}
