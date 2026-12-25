import { useCallback, useEffect, useRef, useState } from "react"
import { Pressable, StyleProp, View, ViewStyle } from "react-native"
import { Ellipse } from "react-native-svg"
import { useVisible } from "@/components/visibleContext"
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
import {
    MascotMood,
    VB_H,
    VB_W,
    Face,
    hasOpenEyes,
    origin,
    Layer,
    Extras,
    Handle,
    Groceries,
    LeftArm,
    RightArm,
    Body,
    Eyes,
    Brows,
    Mouth,
    ThinkingDot,
} from "@/components/mascotArt"

const EASE = Easing.inOut(Easing.quad)

const SWAY = Easing.inOut(Easing.sin)

const OUT = Easing.bezier(0.23, 1, 0.32, 1)

const SETTLE = { duration: 400, dampingRatio: 0.55 }

const rand = (a: number, b: number) => a + Math.random() * (b - a)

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
 * and a little dance. Out of sight it rests, and it greets again when it comes back.
 */
export default function Mascot({ mood = "calm", size = 96, style, label, ground = true, interactive = true }: Props) {
    const reduce = useReducedMotion()
    const visible = useVisible()
    const still = reduce || !visible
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
        if (still) {
            cancelAnimation(breath)
            breath.set(1)
            return
        }
        const slow = mood === "sleepy" || mood === "sad"
        breath.set(
            withRepeat(withTiming(slow ? 1.035 : 1.02, { duration: slow ? 2200 : 1700, easing: SWAY }), -1, true)
        )
    }, [still, mood, breath])

    // Groceries sway like they're being carried.
    useEffect(() => {
        if (still) {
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
    }, [still, mood, sway])

    // Z's drift up, sparkles twinkle, the tear rolls down: one 0→1 loop drives all three.
    useEffect(() => {
        if (still || (mood !== "sleepy" && mood !== "cheer" && mood !== "sad")) {
            cancelAnimation(float)
            float.set(0)
            return
        }
        float.set(0)
        const duration = mood === "sleepy" ? 2400 : mood === "sad" ? 1700 : 900
        float.set(withRepeat(withTiming(1, { duration, easing: SWAY }), -1, mood === "cheer"))
    }, [still, mood, float])

    // Thinking: a slow, steady bob with the head tilted.
    useEffect(() => {
        if (still || mood !== "thinking") return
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
    }, [still, mood, size, tilt, hop])

    // Sad arrival: a little slump, like a sigh.
    useEffect(() => {
        if (still || mood !== "sad") return
        squash.set(withSequence(withTiming(0.88, { duration: 380, easing: OUT }), withSpring(1, SETTLE)))
    }, [mood, still, squash])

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
        if (still || mood !== "cheer") return
        const timer = setTimeout(dance, 150)
        return () => clearTimeout(timer)
    }, [mood, still, dance])

    // Waving: three waves on arrival, then again every few seconds, with a hop hello.
    useEffect(() => {
        if (still || mood !== "wave") return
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
    }, [still, mood, size, wave, hop])

    // Blinks on their own random rhythm, sometimes a double blink.
    const eyesOpen = hasOpenEyes(face)
    useEffect(() => {
        if (still || !eyesOpen) return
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
    }, [still, eyesOpen, blink])

    // Idle fidgets: every few seconds one small, random thing.
    useEffect(() => {
        if (still || mood === "cheer" || mood === "thinking") return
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
    }, [still, mood, size, u, glance, tilt, squash, hop, rustle, wave])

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
                        <ThinkingDot x={90 * u} y={34 * u} size={5 * u} delay={0} reduce={still} />
                        <ThinkingDot x={100 * u} y={26 * u} size={6 * u} delay={160} reduce={still} />
                        <ThinkingDot x={110 * u} y={16 * u} size={7 * u} delay={320} reduce={still} />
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
