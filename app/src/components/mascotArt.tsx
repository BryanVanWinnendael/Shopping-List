import { ReactNode, useEffect } from "react"
import Svg, { Ellipse, G, Path } from "react-native-svg"
import Animated, {
    Easing,
    cancelAnimation,
    useAnimatedStyle,
    useSharedValue,
    withDelay,
    withRepeat,
    withSequence,
    withTiming,
} from "react-native-reanimated"

/**
 * The app's one mascot: a round shopping bag with groceries poking out (two
 * leek leaves and a baguette). Same family as Plouto's sprout: flat shapes, a
 * warm ink face, soft cheeks, and small motion that always has a reason.
 *
 * Moods:
 *  - calm      default, neutral
 *  - happy     things went well (list done, recipe saved)
 *  - wave      greetings and empty states
 *  - cheer     a moment worth celebrating; opens with a little dance
 *  - thinking  the assistant is working on an answer
 *  - sleepy    nothing to do here
 *  - sad       something failed; gentle, never scolding
 *
 * Reduce Motion stops every movement; a tap still changes the face and gives
 * a haptic. Hidden from VoiceOver unless a label is passed.
 */
export type MascotMood = "calm" | "happy" | "wave" | "cheer" | "thinking" | "sleepy" | "sad"

const INK = "#2A2320"

const BODY = "#F59A76"

const BODY_SHADE = "#E07C58"

const RIM = "#E8835F"

const HANDLE = "#C9643F"

const ARM = "#EE8C67"

const FOOT = "#C9673F"

const CHEEK = "#E8505F"

const MOUTH = "#7A3B2E"

const LEAF_A = "#3FA36B"

const LEAF_B = "#5CBF85"

const STEM = "#2F8F5B"

const BREAD = "#E9B872"

const BREAD_SCORE = "#C98F45"

/** Drawing space. Every layer shares this viewBox so they stack exactly. */
export const VB_W = 120

export const VB_H = 128

export const origin = (x: number, y: number) => `${(x / VB_W) * 100}% ${(y / VB_H) * 100}%`

/** Internal faces: the moods plus "joy" (closed happy eyes) for tap reactions. */
const SWAY = Easing.inOut(Easing.sin)

export type Face = MascotMood | "joy"

export const hasOpenEyes = (face: Face) => face !== "joy" && face !== "cheer" && face !== "sleepy"

export function Eyes({ face }: { face: Face }) {
    if (face === "joy" || face === "cheer") {
        return (
            <G stroke={INK} strokeWidth={3.4} strokeLinecap="round" fill="none">
                <Path d="M42 82 Q48 75 54 82" />
                <Path d="M66 82 Q72 75 78 82" />
            </G>
        )
    }
    if (face === "sleepy") {
        return (
            <G stroke={INK} strokeWidth={3} strokeLinecap="round" fill="none">
                <Path d="M42 80 Q48 85 54 80" />
                <Path d="M66 80 Q72 85 78 80" />
            </G>
        )
    }
    // Thinking: pupils look up and to the side.
    const dx = face === "thinking" ? 1.6 : 0
    const dy = face === "thinking" ? -1.8 : 0
    return (
        <G>
            <Ellipse cx={48 + dx} cy={80 + dy} rx={4.4} ry={5} fill={INK} />
            <Ellipse cx={72 + dx} cy={80 + dy} rx={4.4} ry={5} fill={INK} />
            <Ellipse cx={49.6 + dx} cy={78.2 + dy} rx={1.5} ry={1.6} fill="#FFFFFF" />
            <Ellipse cx={73.6 + dx} cy={78.2 + dy} rx={1.5} ry={1.6} fill="#FFFFFF" />
        </G>
    )
}

export function Brows({ face }: { face: Face }) {
    if (face === "sad") {
        return (
            <G stroke={INK} strokeWidth={2.2} strokeLinecap="round" fill="none">
                <Path d="M42 72 Q47 71 52 67.5" />
                <Path d="M78 72 Q73 71 68 67.5" />
            </G>
        )
    }
    if (face === "thinking") {
        return (
            <G stroke={INK} strokeWidth={2.2} strokeLinecap="round" fill="none">
                <Path d="M43 70 Q47 68 52 69" />
                <Path d="M68 67 Q73 65 77 67" />
            </G>
        )
    }
    return null
}

export function Mouth({ face }: { face: Face }) {
    switch (face) {
        case "cheer":
            return <Path d="M51 90 Q60 104 69 90 Z" fill={MOUTH} />
        case "happy":
        case "joy":
        case "wave":
            return <Path d="M53 90 Q60 99 67 90 Z" fill={MOUTH} />
        case "sleepy":
            return <Ellipse cx={60} cy={93} rx={2.6} ry={2.2} fill={MOUTH} />
        case "thinking":
            return <Path d="M56 93 Q61 91 65 93.5" stroke={INK} strokeWidth={2.6} strokeLinecap="round" fill="none" />
        case "sad":
            return <Path d="M54 96 Q60 90.5 66 96" stroke={INK} strokeWidth={2.6} strokeLinecap="round" fill="none" />
        default:
            return <Path d="M54 91 Q60 96 66 91" stroke={INK} strokeWidth={2.6} strokeLinecap="round" fill="none" />
    }
}

export function LeftArm({ face }: { face: Face }) {
    return face === "cheer" ? (
        <Ellipse cx={18} cy={66} rx={5.5} ry={9} fill={ARM} transform="rotate(-35 18 66)" />
    ) : (
        <Ellipse cx={19} cy={92} rx={5} ry={8} fill={ARM} transform="rotate(25 19 92)" />
    )
}

export function RightArm({ face }: { face: Face }) {
    if (face === "cheer") return <Ellipse cx={102} cy={66} rx={5.5} ry={9} fill={ARM} transform="rotate(35 102 66)" />
    if (face === "wave") return <Ellipse cx={103} cy={64} rx={5.5} ry={9} fill={ARM} transform="rotate(40 103 64)" />
    // Thinking: the hand comes up to the chin.
    if (face === "thinking") return <Ellipse cx={92} cy={96} rx={5} ry={8} fill={ARM} transform="rotate(-60 92 96)" />
    return <Ellipse cx={101} cy={92} rx={5} ry={8} fill={ARM} transform="rotate(-25 101 92)" />
}

/** What's in the bag: two leek leaves and a baguette, behind the front of the bag. */
export function Groceries({ face }: { face: Face }) {
    const droop = face === "sleepy" || face === "sad"
    return (
        <G>
            <G transform={droop ? "rotate(14 74 52)" : undefined}>
                <Path d="M70 54 L84 22 Q87 17 91 19 Q94 22 92 27 L80 56 Z" fill={BREAD} />
                <G stroke={BREAD_SCORE} strokeWidth={1.8} strokeLinecap="round">
                    <Path d="M84 30 L89 32" />
                    <Path d="M81 37 L86 39" />
                    <Path d="M78 44 L83 46" />
                </G>
            </G>
            <Path d="M50 52 C50 44 49 38 50 33" stroke={STEM} strokeWidth={4} strokeLinecap="round" fill="none" />
            <G transform={droop ? "rotate(-26 50 34)" : undefined}>
                <Path d="M50 34 C43 20 29 18 22 24 C28 34 41 38 50 34 Z" fill={LEAF_A} />
                <Path
                    d="M48 33 C41 29 34 27 28 27"
                    stroke={STEM}
                    strokeWidth={1.4}
                    strokeLinecap="round"
                    fill="none"
                    opacity={0.5}
                />
            </G>
            <G transform={droop ? "rotate(22 50 33)" : undefined}>
                <Path d="M50 33 C54 19 66 14 74 18 C70 29 59 35 50 33 Z" fill={LEAF_B} />
            </G>
        </G>
    )
}

export function Handle() {
    return <Path d="M40 54 C40 30 80 30 80 54" stroke={HANDLE} strokeWidth={5.5} strokeLinecap="round" fill="none" />
}

export function Body() {
    return (
        <G>
            <Ellipse cx={46} cy={117} rx={8.5} ry={4.5} fill={FOOT} />
            <Ellipse cx={74} cy={117} rx={8.5} ry={4.5} fill={FOOT} />
            {/* The bag: a soft trapezoid, wider at the bottom. */}
            <Path
                d="M34 48 H86 Q93 48 94 55 L100 103 Q101.5 115 89 115 H31 Q18.5 115 20 103 L26 55 Q27 48 34 48 Z"
                fill={BODY}
            />
            {/* Folded rim along the top edge. */}
            <Path d="M27.4 55 Q28 48 34 48 H86 Q92 48 92.6 55 Z" fill={RIM} />
            <Path
                d="M22 98 C26 110 40 115 60 115 C80 115 94 110 98 98 C90 106 78 109 60 109 C42 109 30 106 22 98 Z"
                fill={BODY_SHADE}
                opacity={0.55}
            />
            <Ellipse cx={36} cy={64} rx={7} ry={4} fill="#FFFFFF" opacity={0.35} transform="rotate(-60 36 64)" />
            <Ellipse cx={38} cy={90} rx={6.5} ry={3.8} fill={CHEEK} opacity={0.4} />
            <Ellipse cx={82} cy={90} rx={6.5} ry={3.8} fill={CHEEK} opacity={0.4} />
        </G>
    )
}

export function Extras({ face }: { face: Face }) {
    if (face === "sad") {
        return <Path d="M44 84.5 C40.8 90 40.2 93.2 44 95 C47.8 93.2 47.2 90 44 84.5 Z" fill="#7DB7E8" />
    }
    if (face === "sleepy") {
        return (
            <G stroke="#8C7FB0" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" fill="none">
                <Path d="M94 44 H102 L94 52 H102" />
                <Path d="M104 30 H110 L104 36 H110" />
            </G>
        )
    }
    if (face === "cheer") {
        return (
            <G>
                <Path d="M10 40 L12 46 L18 48 L12 50 L10 56 L8 50 L2 48 L8 46 Z" fill="#E3AE3C" />
                <Path d="M106 34 L107.5 39 L112 40.5 L107.5 42 L106 47 L104.5 42 L100 40.5 L104.5 39 Z" fill={LEAF_A} />
                <Path d="M100 106 L101 109 L104 110 L101 111 L100 114 L99 111 L96 110 L99 109 Z" fill="#F08A6C" />
            </G>
        )
    }
    return null
}

/** Three thinking dots that bob one after another. */
export function ThinkingDot({
    x,
    y,
    size,
    delay,
    reduce,
}: {
    x: number
    y: number
    size: number
    delay: number
    reduce: boolean
}) {
    const bob = useSharedValue(0)

    useEffect(() => {
        if (reduce) {
            bob.set(0.5)
            return
        }
        bob.set(
            withDelay(
                delay,
                withRepeat(
                    withSequence(
                        withTiming(1, { duration: 360, easing: SWAY }),
                        withTiming(0, { duration: 360, easing: SWAY }),
                        withTiming(0, { duration: 280 })
                    ),
                    -1
                )
            )
        )
        return () => cancelAnimation(bob)
    }, [bob, delay, reduce])

    const style = useAnimatedStyle(() => ({
        opacity: 0.35 + bob.get() * 0.65,
        transform: [{ translateY: -bob.get() * 3 }],
    }))

    return (
        <Animated.View
            style={[
                {
                    position: "absolute",
                    left: x,
                    top: y,
                    width: size,
                    height: size,
                    borderRadius: size / 2,
                    backgroundColor: "#8C7FB0",
                },
                style,
            ]}
        />
    )
}

export function Layer({ w, h, children }: { w: number; h: number; children: ReactNode }) {
    return (
        <Svg width={w} height={h} viewBox={`0 0 ${VB_W} ${VB_H}`} style={{ position: "absolute", left: 0, top: 0 }}>
            {children}
        </Svg>
    )
}

/** Static drawing, no motion: for small inline spots (list rows, buttons). */
export function MascotArt({
    mood = "calm",
    size = 40,
    ground = false,
}: {
    mood?: MascotMood
    size?: number
    ground?: boolean
}) {
    return (
        <Svg width={size} height={(size * VB_H) / VB_W} viewBox={`0 0 ${VB_W} ${VB_H}`}>
            {ground && <Ellipse cx={60} cy={122} rx={30} ry={4} fill="#000000" opacity={0.08} />}
            <Extras face={mood} />
            <Handle />
            <Groceries face={mood} />
            <LeftArm face={mood} />
            <RightArm face={mood} />
            <Body />
            <Eyes face={mood} />
            <Brows face={mood} />
            <Mouth face={mood} />
        </Svg>
    )
}
