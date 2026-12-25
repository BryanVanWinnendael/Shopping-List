import { useCallback, useEffect, useRef } from "react"
import { LayoutChangeEvent } from "react-native"
import { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated"
import { MOTION } from "@/theme/tokens"

type Position = { y: number; height: number }

const SLIDE = { duration: MOTION.enter, easing: Easing.bezier(0.23, 1, 0.32, 1) }

/**
 * The card behind the current entry of the menu, which slides to the next one.
 * It fades out on a screen without an entry, like settings.
 */
export function useDrawerIndicator(activeName: string | undefined) {
    const reduceMotion = useReducedMotion()
    const sections = useRef<Record<string, number>>({})
    const items = useRef<Record<string, Position & { section: string }>>({})

    const y = useSharedValue(0)
    const height = useSharedValue(0)
    const opacity = useSharedValue(0)

    const place = useCallback(
        (name: string | undefined, animated: boolean) => {
            const item = name ? items.current[name] : undefined
            const top = item && sections.current[item.section]
            if (!item || top === undefined) {
                opacity.set(withTiming(0, { duration: MOTION.press }))
                return
            }

            // From nowhere it appears in place; it only slides between entries.
            const slides = animated && !reduceMotion && opacity.get() > 0
            y.set(slides ? withTiming(top + item.y, SLIDE) : top + item.y)
            height.set(item.height)
            opacity.set(animated ? withTiming(1, { duration: MOTION.press }) : 1)
        },
        [reduceMotion, y, height, opacity]
    )

    useEffect(() => place(activeName, true), [activeName, place])

    const onSectionLayout = (section: string) => (event: LayoutChangeEvent) => {
        sections.current[section] = event.nativeEvent.layout.y
        if (activeName && items.current[activeName]?.section === section) place(activeName, false)
    }

    const onItemLayout = (section: string, name: string) => (event: LayoutChangeEvent) => {
        const { layout } = event.nativeEvent
        items.current[name] = { section, y: layout.y, height: layout.height }
        if (name === activeName) place(activeName, false)
    }

    const indicatorStyle = useAnimatedStyle(() => ({
        height: height.get(),
        opacity: opacity.get(),
        transform: [{ translateY: y.get() }],
    }))

    return { indicatorStyle, onSectionLayout, onItemLayout }
}
