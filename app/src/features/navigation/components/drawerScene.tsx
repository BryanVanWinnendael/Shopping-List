import { ReactNode, useEffect, useRef } from "react"
import { StyleSheet, View } from "react-native"
import Animated, { FadeIn, FadeOut, interpolate, useAnimatedStyle } from "react-native-reanimated"
import { useDrawerProgress } from "expo-router/drawer"
import { usePathname } from "expo-router"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { LinearGradient } from "expo-linear-gradient"
import NavButton from "@/features/navigation/components/navButton"
import Header from "@/features/navigation/components/header"
import HeaderGradient from "@/features/navigation/components/headerGradient"
import SceneFade from "@/features/navigation/components/sceneFade"
import useThemes from "@/theme/useThemes"
import { HEADER_ROW_HEIGHT, HEADER_ROW_TOP, MOTION } from "@/theme/tokens"

// Matches /recipes/[id] and /online-recipes/[id]: detail pages draw their own chrome.
const RECIPE_DETAIL_REGEX = /^\/(online-)?recipes\/[^/]+$/

// Close to the iPhone's own display corner, so the pushed screen looks like a card of the device.
const OPEN_RADIUS = 44

const FADE_IN = FadeIn.duration(MOTION.enter)
const FADE_OUT = FadeOut.duration(MOTION.press)

type Props = {
    children: ReactNode
    openDrawer: () => void
}

/**
 * Wraps every drawer screen. While the drawer opens, the screen slides right
 * (the drawer itself stays put underneath), rounds its corners and dims, so it
 * reads as a card you pushed aside. Everything is driven by the drawer's own
 * progress value on the UI thread; nothing re-renders while it moves.
 */
export default function DrawerScene({ children, openDrawer }: Props) {
    const { vars, isLight } = useThemes()
    const insets = useSafeAreaInsets()
    const pathname = usePathname()
    const progress = useDrawerProgress()

    // A new screen has its header at once; coming back from a detail page it fades in.
    const mounted = useRef(false)
    useEffect(() => {
        mounted.current = true
    }, [])

    const showHeader = !RECIPE_DETAIL_REGEX.test(pathname)
    const dimTo = isLight ? 0.14 : 0.45

    const sceneStyle = useAnimatedStyle(() => ({
        borderRadius: interpolate(progress.get(), [0, 1], [0, OPEN_RADIUS]),
    }))

    const dimStyle = useAnimatedStyle(() => ({
        opacity: progress.get() * dimTo,
    }))

    return (
        <View style={[styles.outer, isLight && styles.outerShadow]}>
            <Animated.View style={[styles.scene, { backgroundColor: vars.backgroundColor }, sceneStyle]}>
                {children}

                {showHeader && (
                    <Animated.View
                        pointerEvents="box-none"
                        entering={mounted.current ? FADE_IN : undefined}
                        exiting={FADE_OUT}
                        style={StyleSheet.absoluteFill}
                    >
                        {/* Soft fade under the status bar so floating controls never sit on busy rows. */}
                        <LinearGradient
                            pointerEvents="none"
                            colors={[vars.backgroundColor, `${vars.backgroundColor}00`]}
                            locations={[0.55, 1]}
                            style={[styles.fade, { height: insets.top + HEADER_ROW_HEIGHT + 16 }]}
                        />
                        <HeaderGradient />
                        <View pointerEvents="box-none" style={[styles.header, { top: insets.top + HEADER_ROW_TOP }]}>
                            <NavButton open={openDrawer} />
                            <Header />
                        </View>
                    </Animated.View>
                )}

                <SceneFade />

                <Animated.View
                    pointerEvents="none"
                    style={[StyleSheet.absoluteFill, { backgroundColor: vars.scrimColor }, dimStyle]}
                />
            </Animated.View>
        </View>
    )
}

const styles = StyleSheet.create({
    outer: {
        flex: 1,
    },
    outerShadow: {
        shadowColor: "#5B4A2E",
        shadowOffset: { width: -6, height: 0 },
        shadowOpacity: 0.12,
        shadowRadius: 24,
    },
    scene: {
        flex: 1,
        overflow: "hidden",
        borderCurve: "continuous",
    },
    fade: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
    },
    header: {
        position: "absolute",
        left: 16,
        right: 16,
        height: HEADER_ROW_HEIGHT,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
    },
})
