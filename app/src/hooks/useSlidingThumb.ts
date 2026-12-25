import { useEffect, useRef, useState } from "react"
import { LayoutChangeEvent } from "react-native"
import { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated"

type Options = {
    index: number
    count: number
    /** Space between the track and its segments. */
    inset: number
    duration: number
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1)

/** The thumb of a segmented control, which slides to the selected segment. It jumps with Reduce Motion. */
export function useSlidingThumb({ index, count, inset, duration }: Options) {
    const reduceMotion = useReducedMotion()
    const [trackWidth, setTrackWidth] = useState(0)
    const segmentWidth = trackWidth > 0 ? (trackWidth - inset * 2) / count : 0

    const offset = useSharedValue(0)
    const placed = useRef(false)

    useEffect(() => {
        if (segmentWidth <= 0) return

        const target = index * segmentWidth

        // The first placement jumps too; only later changes slide.
        if (!placed.current || reduceMotion) {
            offset.set(target)
            placed.current = true
            return
        }

        offset.set(withTiming(target, { duration, easing: EASE_OUT }))
    }, [index, segmentWidth, duration, reduceMotion, offset])

    const thumbStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: offset.get() }],
    }))

    const onTrackLayout = (event: LayoutChangeEvent) => setTrackWidth(event.nativeEvent.layout.width)

    return { segmentWidth, thumbStyle, onTrackLayout }
}
