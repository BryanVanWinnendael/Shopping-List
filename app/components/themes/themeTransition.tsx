import { ReactNode, useCallback, useEffect, useRef, useState } from "react"
import { Appearance, Image, StyleSheet, View, type LayoutChangeEvent, type ViewInstance } from "react-native"
import Animated, {
    Easing,
    useAnimatedStyle,
    useReducedMotion,
    useSharedValue,
    withTiming,
} from "react-native-reanimated"
import { captureRef, releaseCapture } from "react-native-view-shot"
import * as Haptics from "expo-haptics"
import { useSettingsStore } from "@/stores/useSettingsStore"
import useThemes from "@/hooks/themes/useThemes"
import { Theme } from "@/types"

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
 * Reduce Motion gets a short crossfade instead. If capturing fails (e.g. a
 * build without the view-shot module) the theme just switches instantly.
 */

const REVEAL_MS = 520
const FADE_MS = 220
// Ease-out: the circle visibly moves the moment it starts, then settles.
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1)
// Never scale exactly 0: the counter-scale divides by it.
const MIN_SCALE = 0.001

type Mode = "circle" | "fade"
type Shot = { uri: string; mode: Mode }

let runner: ((theme: Theme) => Promise<void>) | null = null

/** Switch the app theme with the circular reveal (falls back to an instant switch). */
export function switchTheme(theme: Theme) {
    if (runner) return runner(theme)
    return Promise.resolve(useSettingsStore.getState().setTheme(theme))
}

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

export default function ThemeTransition({ children }: { children: ReactNode }) {
    const { vars } = useThemes()
    const appRef = useRef<ViewInstance>(null)
    const reduce = useReducedMotion()

    const [size, setSize] = useState({ width: 0, height: 0 })
    const [shot, setShot] = useState<Shot | null>(null)
    const shotLoaded = useRef<(() => void) | null>(null)
    const busy = useRef(false)

    const scale = useSharedValue(1)
    const fade = useSharedValue(1)

    const { width, height } = size
    // The circle is centred on the top-left corner, so its radius must reach the far corner.
    const radius = Math.ceil(Math.hypot(width, height)) + 8
    const clipping = shot?.mode === "circle"

    const onLayout = useCallback((e: LayoutChangeEvent) => {
        const { width: w, height: h } = e.nativeEvent.layout
        setSize((s) => (s.width === w && s.height === h ? s : { width: w, height: h }))
    }, [])

    const run = useCallback(
        async (theme: Theme) => {
            const { theme: current, setTheme } = useSettingsStore.getState()
            if (theme === current) return
            if (busy.current || !appRef.current || !width) {
                setTheme(theme)
                return
            }

            busy.current = true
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

                // 3. Switch the theme; let it render and paint.
                setTheme(theme)
                await nextFrame()
                await nextFrame()

                // 4. Reveal.
                if (mode === "fade") {
                    fade.set(withTiming(0, { duration: FADE_MS }))
                    await wait(FADE_MS + 20)
                } else {
                    scale.set(withTiming(1, { duration: REVEAL_MS, easing: EASE_OUT }))
                    await wait(REVEAL_MS + 20)
                }
            } catch {
                // No capture available: still switch, just without the reveal.
                setTheme(theme)
            } finally {
                scale.set(1)
                setShot(null)
                fade.set(1)
                shotLoaded.current = null
                busy.current = false
                if (uri) releaseCapture(uri)
            }
        },
        [reduce, fade, scale, width]
    )

    useEffect(() => {
        runner = run
        return () => {
            if (runner === run) runner = null
        }
    }, [run])

    // Native controls (keyboard, switches, system sheets) follow the app theme.
    const theme = useSettingsStore((state) => state.theme)
    useEffect(() => {
        Appearance.setColorScheme(theme === "light" ? "light" : "dark")
    }, [theme])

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
