import { ReactNode, useCallback, useEffect, useRef, useState } from "react"
import { Pressable, StyleProp, View, ViewStyle } from "react-native"
import Svg, { Ellipse, G, Path } from "react-native-svg"
import * as Haptics from "expo-haptics"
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
const VB_W = 120
const VB_H = 128
const origin = (x: number, y: number) => `${(x / VB_W) * 100}% ${(y / VB_H) * 100}%`

const EASE = Easing.inOut(Easing.quad)
const SWAY = Easing.inOut(Easing.sin)
const OUT = Easing.bezier(0.23, 1, 0.32, 1)
const SETTLE = { duration: 400, dampingRatio: 0.55 }
const rand = (a: number, b: number) => a + Math.random() * (b - a)

/** Internal faces: the moods plus "joy" (closed happy eyes) for tap reactions. */
type Face = MascotMood | "joy"
const hasOpenEyes = (face: Face) => face !== "joy" && face !== "cheer" && face !== "sleepy"

function Eyes({ face }: { face: Face }) {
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

function Brows({ face }: { face: Face }) {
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

function Mouth({ face }: { face: Face }) {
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

function LeftArm({ face }: { face: Face }) {
    return face === "cheer" ? (
        <Ellipse cx={18} cy={66} rx={5.5} ry={9} fill={ARM} transform="rotate(-35 18 66)" />
    ) : (
        <Ellipse cx={19} cy={92} rx={5} ry={8} fill={ARM} transform="rotate(25 19 92)" />
    )
}

function RightArm({ face }: { face: Face }) {
    if (face === "cheer") return <Ellipse cx={102} cy={66} rx={5.5} ry={9} fill={ARM} transform="rotate(35 102 66)" />
    if (face === "wave") return <Ellipse cx={103} cy={64} rx={5.5} ry={9} fill={ARM} transform="rotate(40 103 64)" />
    // Thinking: the hand comes up to the chin.
    if (face === "thinking") return <Ellipse cx={92} cy={96} rx={5} ry={8} fill={ARM} transform="rotate(-60 92 96)" />
    return <Ellipse cx={101} cy={92} rx={5} ry={8} fill={ARM} transform="rotate(-25 101 92)" />
}

/** What's in the bag: two leek leaves and a baguette, behind the front of the bag. */
function Groceries({ face }: { face: Face }) {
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

function Handle() {
    return <Path d="M40 54 C40 30 80 30 80 54" stroke={HANDLE} strokeWidth={5.5} strokeLinecap="round" fill="none" />
}

function Body() {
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

function Extras({ face }: { face: Face }) {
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
function ThinkingDot({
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

function Layer({ w, h, children }: { w: number; h: number; children: ReactNode }) {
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

type Reaction = "jump" | "wiggle" | "rustle" | "dance"
const REACTIONS: Reaction[] = ["jump", "wiggle", "rustle", "dance"]

type Props = {
    mood?: MascotMood
    size?: number
    style?: StyleProp<ViewStyle>
    /** Accessibility label; without one the mascot is decorative. */
    label?: string
    ground?: boolean
    /** Tap to play. On by default. */
    interactive?: boolean
}

/**
 * The mascot, alive: breathing, random blinks and glances, groceries that
 * sway, a waving arm, Z's when sleepy, sparkles on cheer and bobbing dots
 * while thinking. Tapping cycles through a jump, a wiggle, a grocery rustle
 * and a little dance.
 */
export default function Mascot({ mood = "calm", size = 96, style, label, ground = true, interactive = true }: Props) {
    const reduce = useReducedMotion()
    const w = size
    const h = (size * VB_H) / VB_W
    const u = size / VB_W // one viewBox unit in points

    const [flash, setFlash] = useState<Face | null>(null)
    const face: Face = flash ?? mood
    const busyUntil = useRef(0)

    const breath = useSharedValue(1)
    const hop = useSharedValue(0)
    const squash = useSharedValue(1)
    const tilt = useSharedValue(0)
    const sway = useSharedValue(0)
    const rustle = useSharedValue(0)
    const blink = useSharedValue(1)
    const glance = useSharedValue(0)
    const wave = useSharedValue(0)
    const float = useSharedValue(0)
    const turn = useSharedValue(0)

    // Breath: slow, small, always on.
    useEffect(() => {
        if (reduce) {
            cancelAnimation(breath)
            breath.set(1)
            return
        }
        const slow = mood === "sleepy" || mood === "sad"
        breath.set(
            withRepeat(withTiming(slow ? 1.035 : 1.02, { duration: slow ? 2200 : 1700, easing: SWAY }), -1, true)
        )
    }, [reduce, mood, breath])

    // Groceries sway like they're being carried.
    useEffect(() => {
        if (reduce) {
            cancelAnimation(sway)
            sway.set(0)
            return
        }
        const amp = mood === "sleepy" || mood === "sad" ? 2 : 4
        sway.set(
            withRepeat(
                withSequence(
                    withTiming(amp, { duration: 1500, easing: SWAY }),
                    withTiming(-amp, { duration: 1500, easing: SWAY })
                ),
                -1,
                true
            )
        )
    }, [reduce, mood, sway])

    // Z's drift up, sparkles twinkle, the tear rolls down: one 0→1 loop drives all three.
    useEffect(() => {
        if (reduce || (mood !== "sleepy" && mood !== "cheer" && mood !== "sad")) {
            cancelAnimation(float)
            float.set(0)
            return
        }
        float.set(0)
        const duration = mood === "sleepy" ? 2400 : mood === "sad" ? 1700 : 900
        float.set(withRepeat(withTiming(1, { duration, easing: SWAY }), -1, mood === "cheer"))
    }, [reduce, mood, float])

    // Thinking: a slow, steady bob with the head tilted.
    useEffect(() => {
        if (reduce || mood !== "thinking") return
        tilt.set(withTiming(-5, { duration: 300, easing: OUT }))
        hop.set(
            withRepeat(
                withSequence(
                    withTiming(-size * 0.025, { duration: 700, easing: SWAY }),
                    withTiming(0, { duration: 700, easing: SWAY })
                ),
                -1
            )
        )
        return () => {
            tilt.set(withTiming(0, { duration: 250, easing: OUT }))
            hop.set(withTiming(0, { duration: 250, easing: OUT }))
        }
    }, [reduce, mood, size, tilt, hop])

    // Sad arrival: a little slump, like a sigh.
    useEffect(() => {
        if (reduce || mood !== "sad") return
        squash.set(withSequence(withTiming(0.88, { duration: 380, easing: OUT }), withSpring(1, SETTLE)))
    }, [mood, reduce, squash])

    const dance = useCallback(() => {
        const beat = 170
        const q = (v: number, d = beat) => withTiming(v, { duration: d, easing: EASE })
        const steps = 4
        tilt.set(withSequence(...Array.from({ length: steps }, (_, i) => q(i % 2 ? 10 : -10)), q(0, 120)))
        hop.set(
            withSequence(
                ...Array.from({ length: steps }, () => [
                    withTiming(-size * 0.07, { duration: beat / 2, easing: OUT }),
                    withTiming(0, { duration: beat / 2, easing: EASE }),
                ]).flat(),
                withTiming(-size * 0.2, { duration: 260, easing: OUT }),
                withTiming(0, { duration: 220, easing: EASE })
            )
        )
        wave.set(withSequence(...Array.from({ length: steps }, (_, i) => q(i % 2 ? 14 : -24)), q(0, 120)))
        rustle.set(withSequence(...Array.from({ length: steps }, (_, i) => q(i % 2 ? -14 : 14)), q(0, 120)))
        turn.set(
            withSequence(
                withTiming(0, { duration: beat * steps + 40 }),
                withTiming(360, { duration: 480, easing: Easing.inOut(Easing.cubic) }),
                withTiming(0, { duration: 0 })
            )
        )
        squash.set(
            withSequence(
                withTiming(1, { duration: beat * steps + 480 }),
                withTiming(0.86, { duration: 90, easing: OUT }),
                withSpring(1, SETTLE)
            )
        )
    }, [tilt, hop, wave, rustle, turn, squash, size])

    // Celebrations open with the dance.
    useEffect(() => {
        if (reduce || mood !== "cheer") return
        const timer = setTimeout(dance, 150)
        return () => clearTimeout(timer)
    }, [mood, reduce, dance])

    // Waving: three waves on arrival, then again every few seconds, with a hop hello.
    useEffect(() => {
        if (reduce || mood !== "wave") return
        const doWave = () =>
            wave.set(
                withSequence(
                    ...[0, 1, 2].flatMap(() => [
                        withTiming(-22, { duration: 160, easing: EASE }),
                        withTiming(8, { duration: 160, easing: EASE }),
                    ]),
                    withSpring(0, SETTLE)
                )
            )
        hop.set(withSequence(withTiming(-size * 0.1, { duration: 160, easing: OUT }), withSpring(0, SETTLE)))
        doWave()
        const id = setInterval(doWave, 6000)
        return () => clearInterval(id)
    }, [reduce, mood, size, wave, hop])

    // Blinks on their own random rhythm, sometimes a double blink.
    const eyesOpen = hasOpenEyes(face)
    useEffect(() => {
        if (reduce || !eyesOpen) return
        let timer: ReturnType<typeof setTimeout>
        const tick = () => {
            const close = () => [withTiming(0.08, { duration: 65 }), withTiming(1, { duration: 105 })]
            blink.set(
                withSequence(
                    ...close(),
                    ...(Math.random() < 0.25
                        ? [withDelay(60, withTiming(0.08, { duration: 65 })), withTiming(1, { duration: 105 })]
                        : [])
                )
            )
            timer = setTimeout(tick, rand(1600, 4200))
        }
        timer = setTimeout(tick, rand(400, 1800))
        return () => clearTimeout(timer)
    }, [reduce, eyesOpen, blink])

    // Idle fidgets: every few seconds one small, random thing.
    useEffect(() => {
        if (reduce || mood === "cheer" || mood === "thinking") return
        const tt = (v: number, d: number) => withTiming(v, { duration: d, easing: EASE })
        const awake = [
            () => {
                const d = Math.random() < 0.5 ? -1 : 1
                glance.set(
                    withSequence(
                        tt(d * 3 * u, 200),
                        withDelay(rand(500, 900), tt(-d * 3 * u, 260)),
                        withDelay(500, tt(0, 220))
                    )
                )
                tilt.set(withSequence(tt(d * 4, 240), withDelay(500, tt(-d * 4, 320)), withDelay(400, tt(0, 260))))
            },
            () => {
                squash.set(withSequence(tt(0.9, 90), tt(1.06, 110), withSpring(1, SETTLE)))
                hop.set(
                    withSequence(
                        withTiming(0, { duration: 90 }),
                        withTiming(-size * 0.1, { duration: 170, easing: OUT }),
                        withTiming(0, { duration: 160, easing: EASE })
                    )
                )
            },
            () => {
                rustle.set(withSequence(...[12, -12, 9, -9, 5, -5].map((v) => tt(v, 80)), withSpring(0, SETTLE)))
            },
            () => {
                wave.set(withSequence(tt(-16, 140), tt(6, 140), tt(-16, 140), withSpring(0, SETTLE)))
            },
        ]
        const sleepy = [
            () => {
                tilt.set(withSequence(tt(6, 700), withDelay(500, withSpring(0, SETTLE))))
                squash.set(withSequence(tt(0.95, 700), withDelay(500, withSpring(1, SETTLE))))
            },
        ]
        const sad = [
            () => {
                squash.set(withSequence(tt(0.93, 650), withDelay(250, withTiming(1, { duration: 600, easing: OUT }))))
                rustle.set(withSequence(tt(-7, 650), withDelay(250, withTiming(0, { duration: 600, easing: OUT }))))
            },
            () => {
                const d = Math.random() < 0.5 ? -1 : 1
                glance.set(withSequence(tt(d * 2.5 * u, 300), withDelay(900, tt(0, 300))))
            },
        ]
        const moves = mood === "sad" ? sad : mood === "sleepy" ? sleepy : awake
        let last = -1
        let timer: ReturnType<typeof setTimeout>
        const tick = () => {
            if (Date.now() >= busyUntil.current) {
                let i = Math.floor(Math.random() * moves.length)
                if (moves.length > 1 && i === last) i = (i + 1) % moves.length
                last = i
                moves[i]()
            }
            timer = setTimeout(tick, mood === "sleepy" ? rand(4500, 8000) : rand(2800, 6000))
        }
        timer = setTimeout(tick, rand(1200, 3000))
        return () => clearTimeout(timer)
    }, [reduce, mood, size, u, glance, tilt, squash, hop, rustle, wave])

    const reactionIndex = useRef(0)
    const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
    useEffect(
        () => () => {
            if (flashTimer.current) clearTimeout(flashTimer.current)
        },
        []
    )

    const onTap = () => {
        if (mood === "sad" || mood === "thinking") {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(() => {})
            if (reduce) return
            tilt.set(
                withSequence(
                    withTiming(6, { duration: 300, easing: EASE }),
                    withTiming(0, { duration: 500, easing: OUT })
                )
            )
            return
        }
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
        const reaction = REACTIONS[reactionIndex.current++ % REACTIONS.length]
        setFlash(reaction === "dance" ? "cheer" : "joy")
        busyUntil.current = Date.now() + (reaction === "dance" ? 2200 : 1200)
        if (flashTimer.current) clearTimeout(flashTimer.current)
        flashTimer.current = setTimeout(() => setFlash(null), reaction === "dance" ? 1900 : 1100)
        if (reduce) return

        if (reaction === "dance") {
            dance()
        } else if (reaction === "jump") {
            squash.set(
                withSequence(
                    withTiming(0.82, { duration: 90, easing: OUT }),
                    withTiming(1.12, { duration: 120, easing: OUT }),
                    withTiming(1, { duration: 300 }),
                    withTiming(0.88, { duration: 80, easing: OUT }),
                    withSpring(1, SETTLE)
                )
            )
            hop.set(
                withSequence(
                    withTiming(0, { duration: 90 }),
                    withTiming(-size * 0.22, { duration: 220, easing: OUT }),
                    withTiming(0, { duration: 200, easing: EASE })
                )
            )
        } else if (reaction === "wiggle") {
            tilt.set(
                withSequence(
                    withTiming(10, { duration: 70 }),
                    withTiming(-10, { duration: 90 }),
                    withTiming(8, { duration: 90 }),
                    withTiming(-6, { duration: 90 }),
                    withSpring(0, SETTLE)
                )
            )
        } else {
            rustle.set(
                withSequence(
                    ...[20, -20, 16, -16, 10, -10].map((d) => withTiming(d, { duration: 85, easing: EASE })),
                    withSpring(0, SETTLE)
                )
            )
            hop.set(withSequence(withTiming(-size * 0.1, { duration: 300, easing: OUT }), withSpring(0, SETTLE)))
        }
    }

    const bodyStyle = useAnimatedStyle(() => ({
        transform: [
            { translateY: hop.get() },
            { rotate: `${tilt.get()}deg` },
            { scaleY: breath.get() * squash.get() },
            // A flat squeeze instead of a 3D rotateY, so it never slips behind a card.
            { scaleX: (2 - breath.get()) * (2 - squash.get()) * Math.cos((turn.get() * Math.PI) / 180) },
        ],
    }))
    const shadowStyle = useAnimatedStyle(() => {
        const lift = Math.min(1, Math.abs(hop.get()) / (size * 0.22))
        return { opacity: 1 - lift * 0.6, transform: [{ scaleX: 1 - lift * 0.35 }] }
    })
    const groceriesStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${sway.get() + rustle.get()}deg` }] }))
    const eyesStyle = useAnimatedStyle(() => ({ transform: [{ translateX: glance.get() }, { scaleY: blink.get() }] }))
    const armStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${wave.get()}deg` }] }))
    const extrasStyle = useAnimatedStyle(() => {
        const f = float.get()
        if (mood === "sad") {
            return {
                opacity: Math.sin(Math.PI * Math.min(1, f * 1.15)),
                transform: [{ translateY: f * 16 * u }, { scale: 0.6 + Math.min(1, f * 3) * 0.4 }],
            }
        }
        if (mood === "sleepy") {
            return {
                opacity: 0.15 + 0.85 * Math.sin(Math.PI * f),
                transform: [{ translateY: -f * 8 * u }, { translateX: f * 3 * u }],
            }
        }
        return { opacity: 0.55 + f * 0.45, transform: [{ scale: 0.85 + f * 0.2 }] }
    })

    const abs = { position: "absolute" as const, left: 0, top: 0, width: w, height: h }

    const figure = (
        <View style={{ width: w, height: h }}>
            {ground && (
                <Animated.View style={[abs, { transformOrigin: origin(60, 122) }, shadowStyle]}>
                    <Layer w={w} h={h}>
                        <Ellipse cx={60} cy={122} rx={30} ry={4} fill="#000000" opacity={0.08} />
                    </Layer>
                </Animated.View>
            )}
            <Animated.View style={[abs, { transformOrigin: "bottom" }, bodyStyle]}>
                {face !== "sad" && (
                    <Animated.View style={[abs, { transformOrigin: origin(100, 40) }, extrasStyle]}>
                        <Layer w={w} h={h}>
                            <Extras face={face} />
                        </Layer>
                    </Animated.View>
                )}
                <Layer w={w} h={h}>
                    <Handle />
                </Layer>
                <Animated.View style={[abs, { transformOrigin: origin(60, 52) }, groceriesStyle]}>
                    <Layer w={w} h={h}>
                        <Groceries face={face} />
                    </Layer>
                </Animated.View>
                <Layer w={w} h={h}>
                    <LeftArm face={face} />
                </Layer>
                <Animated.View style={[abs, { transformOrigin: origin(95, 78) }, armStyle]}>
                    <Layer w={w} h={h}>
                        <RightArm face={face} />
                    </Layer>
                </Animated.View>
                <Layer w={w} h={h}>
                    <Body />
                </Layer>
                <Animated.View style={[abs, { transformOrigin: origin(60, 80) }, eyesStyle]}>
                    <Layer w={w} h={h}>
                        <Eyes face={face} />
                    </Layer>
                </Animated.View>
                <Layer w={w} h={h}>
                    <Brows face={face} />
                    <Mouth face={face} />
                </Layer>
                {face === "sad" && (
                    <Animated.View style={[abs, { transformOrigin: origin(44, 86) }, extrasStyle]}>
                        <Layer w={w} h={h}>
                            <Extras face="sad" />
                        </Layer>
                    </Animated.View>
                )}
                {face === "thinking" && (
                    <>
                        <ThinkingDot x={90 * u} y={34 * u} size={5 * u} delay={0} reduce={reduce} />
                        <ThinkingDot x={100 * u} y={26 * u} size={6 * u} delay={160} reduce={reduce} />
                        <ThinkingDot x={110 * u} y={16 * u} size={7 * u} delay={320} reduce={reduce} />
                    </>
                )}
            </Animated.View>
        </View>
    )

    const a11y = {
        accessible: !!label,
        accessibilityRole: label ? ("image" as const) : undefined,
        accessibilityLabel: label,
        importantForAccessibility: label ? ("yes" as const) : ("no-hide-descendants" as const),
    }

    if (!interactive) {
        return (
            <View {...a11y} style={style}>
                {figure}
            </View>
        )
    }

    return (
        <Pressable {...a11y} onPress={onTap} hitSlop={8} style={style}>
            {figure}
        </Pressable>
    )
}
