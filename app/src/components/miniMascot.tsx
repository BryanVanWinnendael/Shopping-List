import { useEffect } from "react"
import Animated, {
    cancelAnimation,
    Easing,
    useAnimatedStyle,
    useReducedMotion,
    useSharedValue,
    withDelay,
    withRepeat,
    withSequence,
    withSpring,
    withTiming,
} from "react-native-reanimated"
import { MascotArt, MascotMood } from "@/components/mascotArt"
import { useVisible } from "@/components/visibleContext"

const SWAY = Easing.inOut(Easing.sin)
const OUT = Easing.bezier(0.23, 1, 0.32, 1)
const SETTLE = { duration: 400, dampingRatio: 0.55 }

/** What it stands on has to be on screen first. */
const HELLO_DELAY_MS = 220

type Props = {
    mood: MascotMood
    size: number
    /** Greets again every time this becomes true. */
    active?: boolean
}

/**
 * The mascot for small spots, such as a toast or a button. It moves as one drawing instead of the ten layers of
 * Mascot: at this size nobody sees a blink.
 */
export default function MiniMascot({ mood, size, active = true }: Props) {
    const reduceMotion = useReducedMotion()
    const isMoving = useVisible() && active && !reduceMotion

    const hop = useSharedValue(0)
    const tilt = useSharedValue(0)
    const squash = useSharedValue(1)

    useEffect(() => {
        if (!isMoving) return

        const loop = (from: number, to: number, duration: number) =>
            withSequence(
                withTiming(from, { duration: duration / 2, easing: SWAY }),
                withRepeat(withTiming(to, { duration, easing: SWAY }), -1, true)
            )

        if (mood === "thinking") {
            tilt.set(withTiming(-6, { duration: 300, easing: OUT }))
            hop.set(loop(0, -size * 0.08, 600))
        } else if (mood === "sad") {
            // A sigh.
            squash.set(
                withDelay(
                    HELLO_DELAY_MS,
                    withSequence(withTiming(0.84, { duration: 380, easing: OUT }), withSpring(1, SETTLE))
                )
            )
            tilt.set(loop(-2, 2, 1800))
        } else {
            hop.set(
                withDelay(
                    HELLO_DELAY_MS,
                    withSequence(withTiming(-size * 0.2, { duration: 180, easing: OUT }), withSpring(0, SETTLE))
                )
            )
            tilt.set(loop(-5, 5, 1100))
        }

        return () => {
            for (const value of [hop, tilt, squash]) cancelAnimation(value)
            hop.set(0)
            tilt.set(0)
            squash.set(1)
        }
    }, [isMoving, mood, size, hop, tilt, squash])

    const style = useAnimatedStyle(() => ({
        transform: [
            { translateY: hop.get() },
            { rotate: `${tilt.get()}deg` },
            { scaleY: squash.get() },
            { scaleX: 2 - squash.get() },
        ],
    }))

    return (
        <Animated.View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[{ transformOrigin: "bottom" }, style]}
        >
            <MascotArt mood={mood} size={size} />
        </Animated.View>
    )
}
