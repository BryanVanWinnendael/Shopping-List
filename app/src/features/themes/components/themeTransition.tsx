import { ReactNode, useCallback, useEffect, useRef, useState } from "react"
import { Appearance, Image, StyleSheet, View, type LayoutChangeEvent, type ViewInstance } from "react-native"
import Animated, { useAnimatedStyle, useFrameCallback, useReducedMotion, useSharedValue } from "react-native-reanimated"
import { scheduleOnRN } from "react-native-worklets"
import { captureRef, releaseCapture } from "react-native-view-shot"
import * as Haptics from "expo-haptics"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import useThemes from "@/theme/useThemes"
import { ThemeId } from "@/types"

/**
 * Theme switch, Plouto-style circle reveal from the top-left corner.
 *
 * Only ONE picture is taken: the app in the old theme, laid underneath. The
 * live app itself is then clipped to a circle (scaled to ~0), the theme is
 * switched, and the circle grows until the live app covers the screen again.
 * No second capture and no image decode means the circle starts right after
 * the re-render. The grow is a UI-thread scale transform, the content inside
 * is counter-scaled around the same corner so it stays pinned.
 *
 * Repainting the whole app can hold up the screen for a good part of a second.
 * An ordinary timing keeps counting meanwhile and is over before anything
 * shows, so the reveal counts drawn frames instead: it waits for the screen to
 * run smoothly again and never skips ahead after a hiccup.
 *
 * Another theme picked during the reveal finishes it and plays its own.
 *
 * Reduce Motion gets a short crossfade instead. If capturing fails (e.g. a
 * build without the view-shot module) the theme just switches instantly.
 */

const REVEAL_MS = 520
const FADE_MS = 220
// The most one frame may move the reveal along (a frame at 30 fps).
const MAX_FRAME_MS = 34
// The new theme is on screen after two smooth frames in a row. Don't wait longer
// than a few drawn frames for them, on a phone that is slow all the time.
const SMOOTH_FRAMES = 2
const MAX_WAIT_FRAMES = 6
// In case frames stop coming, e.g. because the app went to the background.
const REVEAL_TIMEOUT_MS = 3000
// Never scale exactly 0: the counter-scale divides by it.
const MIN_SCALE = 0.001

type Mode = "circle" | "fade"
type Shot = { uri: string; mode: Mode }

let runner: ((theme: ThemeId) => Promise<void>) | null = null

/** Switch the app theme with the circular reveal (falls back to an instant switch). */
export function switchTheme(theme: ThemeId) {
    if (runner) return runner(theme)
    return Promise.resolve(useSettingsStore.getState().setTheme(theme))
}

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))

export default function ThemeTransition({ children }: { children: ReactNode }) {
    const { vars, appearance } = useThemes()
    const appRef = useRef<ViewInstance>(null)
    const reduce = useReducedMotion()

    const [size, setSize] = useState({ width: 0, height: 0 })
    const [shot, setShot] = useState<Shot | null>(null)
    const shotLoaded = useRef<(() => void) | null>(null)
    // The theme to end on, and the switch that is under way.
    const wanted = useRef<ThemeId | null>(null)
    const running = useRef<Promise<void> | null>(null)
    const finishReveal = useRef<(() => void) | null>(null)

    const scale = useSharedValue(1)
    const fade = useSharedValue(1)

    const isFade = useSharedValue(false)
    const elapsed = useSharedValue(0)
    const smoothFrames = useSharedValue(0)
    const waitedFrames = useSharedValue(0)

    const handleRevealed = useCallback(() => finishReveal.current?.(), [])

    const drawFrame = useCallback(
        ({ timeSincePreviousFrame }: { timeSincePreviousFrame: number | null }) => {
            "worklet"
            if (timeSincePreviousFrame === null) return

            if (smoothFrames.get() < SMOOTH_FRAMES && waitedFrames.get() < MAX_WAIT_FRAMES) {
                waitedFrames.set(waitedFrames.get() + 1)
                smoothFrames.set(timeSincePreviousFrame < MAX_FRAME_MS ? smoothFrames.get() + 1 : 0)
                return
            }

            const duration = isFade.get() ? FADE_MS : REVEAL_MS
            if (elapsed.get() >= duration) return

            const next = Math.min(elapsed.get() + Math.min(timeSincePreviousFrame, MAX_FRAME_MS), duration)
            elapsed.set(next)

            // Ease-out: the circle visibly moves the moment it starts, then settles.
            const progress = 1 - Math.pow(1 - next / duration, 3)
            if (isFade.get()) fade.set(1 - progress)
            else scale.set(Math.max(progress, MIN_SCALE))

            if (next >= duration) scheduleOnRN(handleRevealed)
        },
        [elapsed, fade, handleRevealed, isFade, scale, smoothFrames, waitedFrames]
    )
    const frames = useFrameCallback(drawFrame, false)

    /** Plays the reveal; resolves when it is over, or cut short by the next switch. */
    const reveal = useCallback(
        (mode: Mode) =>
            new Promise<void>((resolve) => {
                const finish = () => {
                    clearTimeout(timer)
                    frames.setActive(false)
                    finishReveal.current = null
                    resolve()
                }
                const timer = setTimeout(finish, REVEAL_TIMEOUT_MS)
                finishReveal.current = finish

                isFade.set(mode === "fade")
                elapsed.set(0)
                smoothFrames.set(0)
                waitedFrames.set(0)
                frames.setActive(true)
            }),
        [elapsed, frames, isFade, smoothFrames, waitedFrames]
    )

    const { width, height } = size
    // The circle is centred on the top-left corner, so its radius must reach the far corner.
    const radius = Math.ceil(Math.hypot(width, height)) + 8
    const clipping = shot?.mode === "circle"

    const onLayout = useCallback((e: LayoutChangeEvent) => {
        const { width: w, height: h } = e.nativeEvent.layout
        setSize((s) => (s.width === w && s.height === h ? s : { width: w, height: h }))
    }, [])

    const switchOnce = useCallback(
        async (theme: ThemeId) => {
            const { theme: current, setTheme } = useSettingsStore.getState()
            if (theme === current) return
            if (!appRef.current || !width) {
                setTheme(theme)
                return
            }

            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft)

            let uri: string | null = null
            try {
                // 1. Picture the old theme and lay it under the app (or over it for the fade).
                uri = await captureRef(appRef, { format: "jpg", quality: 0.85, result: "tmpfile" })
                const mode: Mode = reduce ? "fade" : "circle"
                await new Promise<void>((resolve) => {
                    const timer = setTimeout(resolve, 400)
                    shotLoaded.current = () => {
                        clearTimeout(timer)
                        resolve()
                    }
                    setShot({ uri: uri!, mode })
                })

                // 2. Hide the live app behind a zero-size circle (the picture looks identical).
                if (mode === "circle") scale.set(MIN_SCALE)
                await nextFrame()

                // 3. Switch the theme, or straight to a newer pick; let it render and paint.
                setTheme(wanted.current ?? theme)
                wanted.current = null
                await nextFrame()
                await nextFrame()

                // 4. Reveal. Skipped when another theme was picked just now.
                if (wanted.current === null) await reveal(mode)
            } catch {
                // No capture available: still switch, just without the reveal.
                setTheme(theme)
            } finally {
                scale.set(1)
                setShot(null)
                fade.set(1)
                shotLoaded.current = null
                if (uri) releaseCapture(uri)
            }
        },
        [reduce, fade, reveal, scale, width]
    )

    const run = useCallback(
        (theme: ThemeId) => {
            wanted.current = theme
            finishReveal.current?.()

            running.current ??= (async () => {
                while (wanted.current !== null) {
                    const next = wanted.current
                    wanted.current = null
                    await switchOnce(next)
                    // Let the app settle back into place before it is pictured again.
                    await nextFrame()
                    await nextFrame()
                }
            })().finally(() => {
                running.current = null
            })
            return running.current
        },
        [switchOnce]
    )

    useEffect(() => {
        runner = run
        return () => {
            if (runner === run) runner = null
        }
    }, [run])

    // Native controls (keyboard, switches, system sheets) follow the app theme.
    useEffect(() => {
        Appearance.setColorScheme(appearance)
    }, [appearance])

    const circleStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }))
    const contentStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 / scale.get() }] }))
    const fadeStyle = useAnimatedStyle(() => ({ opacity: fade.get() }))

    const picture = shot && (
        <Image
            source={{ uri: shot.uri }}
            style={[styles.picture, { width, height }]}
            fadeDuration={0}
            onLoad={() => shotLoaded.current?.()}
        />
    )

    return (
        <View style={[styles.fill, { backgroundColor: vars.backgroundColor }]} onLayout={onLayout}>
            {clipping && picture}

            {/* Outer: the circle (only shaped while clipping). Inner: the app, counter-scaled. */}
            <Animated.View
                pointerEvents={shot ? "none" : "auto"}
                style={[
                    clipping
                        ? {
                              position: "absolute",
                              left: -radius,
                              top: -radius,
                              width: radius * 2,
                              height: radius * 2,
                              borderRadius: radius,
                              overflow: "hidden",
                          }
                        : styles.fill,
                    circleStyle,
                ]}
            >
                <Animated.View
                    ref={appRef}
                    collapsable={false}
                    style={[
                        clipping
                            ? { position: "absolute", left: radius, top: radius, width, height, transformOrigin: "0 0" }
                            : styles.fill,
                        { backgroundColor: vars.backgroundColor },
                        contentStyle,
                    ]}
                >
                    {children}
                </Animated.View>
            </Animated.View>

            {shot?.mode === "fade" && (
                <Animated.View pointerEvents="none" style={[styles.picture, fadeStyle]}>
                    {picture}
                </Animated.View>
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    fill: {
        flex: 1,
    },
    picture: {
        position: "absolute",
        left: 0,
        top: 0,
    },
})
