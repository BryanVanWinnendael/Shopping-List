import { ReactNode, useEffect } from "react"
import { StyleSheet, View } from "react-native"
import Animated, {
    Easing,
    interpolate,
    useAnimatedStyle,
    useReducedMotion,
    useSharedValue,
    withTiming,
} from "react-native-reanimated"
import { create } from "zustand"
import { BORDER_RADIUS_XL } from "@/theme/tokens"

// Keeps pace with the system's own sheet.
const MOVE = { duration: 420, easing: Easing.bezier(0.32, 0.72, 0, 1) }
const PAGE_SCALE = 0.92

/** How many sheets are open: one can open another. */
const useOpenSheets = create<{ count: number }>(() => ({ count: 0 }))

const add = (amount: number) => useOpenSheets.setState(({ count }) => ({ count: count + amount }))

/** For a sheet: the page steps back for as long as this is true. */
export function useSheetBackdrop(isOpen: boolean) {
    useEffect(() => {
        if (!isOpen) return

        add(1)
        return () => add(-1)
    }, [isOpen])
}

/**
 * The app behind the sheets. It steps back a little while one is open, so the
 * sheet clearly lies on top of the page you were on. The sheet itself dims it.
 */
export default function SheetBackdrop({ children }: { children: ReactNode }) {
    const isOpen = useOpenSheets((state) => state.count > 0)
    const reduceMotion = useReducedMotion()
    const progress = useSharedValue(0)

    useEffect(() => {
        progress.set(withTiming(isOpen && !reduceMotion ? 1 : 0, MOVE))
    }, [isOpen, reduceMotion, progress])

    const pageStyle = useAnimatedStyle(() => ({
        borderRadius: interpolate(progress.get(), [0, 1], [0, BORDER_RADIUS_XL]),
        transform: [{ scale: interpolate(progress.get(), [0, 1], [1, PAGE_SCALE]) }],
    }))
    // Only there while the page is smaller than the screen.
    const groundStyle = useAnimatedStyle(() => ({ opacity: progress.get() > 0 ? 1 : 0 }))

    return (
        <View style={styles.fill}>
            <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.ground, groundStyle]} />
            <Animated.View style={[styles.fill, styles.page, pageStyle]}>{children}</Animated.View>
        </View>
    )
}

const styles = StyleSheet.create({
    fill: {
        flex: 1,
    },
    ground: {
        backgroundColor: "#000000",
    },
    page: {
        overflow: "hidden",
        borderCurve: "continuous",
    },
})
