import { useCallback, useEffect } from "react"
import { StyleSheet, Text, useWindowDimensions, View } from "react-native"
import { Image } from "expo-image"
import Animated, {
    Easing,
    Extrapolation,
    interpolate,
    interpolateColor,
    useAnimatedStyle,
    useReducedMotion,
    useSharedValue,
    withTiming,
} from "react-native-reanimated"
import { scheduleOnRN } from "react-native-worklets"
import {
    endFlight,
    Flight,
    setFlightEnabled,
    showFlight,
    useFlightStore,
} from "@/components/photo-flight/usePhotoFlight"
import { PHOTO_PARALLAX } from "@/components/parallaxPhoto"
import { BORDER_RADIUS_M, BORDER_RADIUS_XL, DISPLAY_FONT, PAGE_TITLE, PHOTO_HEIGHT, SPACING } from "@/theme/tokens"
import useThemes from "@/theme/useThemes"

// Quick to leave, long to settle, like the system's own transitions.
const FLY = { duration: 460, easing: Easing.bezier(0.32, 0.72, 0, 1) }
// The photo comes from the cache; don't let the tap wait longer for it.
const MAX_WAIT_MS = 100

/** Draws the photo and the title that fly between a card and its page, over everything else. */
export default function PhotoFlight() {
    const flight = useFlightStore((state) => state.flight)
    const reduceMotion = useReducedMotion()

    useEffect(() => {
        setFlightEnabled(!reduceMotion)
        return () => setFlightEnabled(false)
    }, [reduceMotion])

    return flight ? <Flying key={flight.source.id} flight={flight} /> : null
}

function Flying({ flight }: { flight: Flight }) {
    const { vars } = useThemes()
    const { width: pageWidth } = useWindowDimensions()
    const shown = useFlightStore((state) => state.shown)
    const { card, direction, scrolled } = flight
    const { photo, photoRect, titleRect, titleStyle, colors } = card

    // 0 is on the card, 1 on the page.
    const progress = useSharedValue(direction === "open" ? 0 : 1)

    const land = useCallback(() => endFlight(), [])

    useEffect(() => {
        if (!photo) return showFlight()
        const timer = setTimeout(showFlight, MAX_WAIT_MS)
        return () => clearTimeout(timer)
    }, [photo, direction])

    useEffect(() => {
        if (!shown) return
        progress.set(
            withTiming(direction === "open" ? 1 : 0, FLY, (finished) => {
                // Not when it turned around halfway.
                if (finished) scheduleOnRN(land)
            })
        )
    }, [shown, direction, progress, land])

    // The photo keeps its size and only scales, so it never has to be drawn
    // again: large enough for the page, and its frame crops it like "cover".
    const aspect = card.aspect ?? pageWidth / PHOTO_HEIGHT
    const photoHeight = Math.max(PHOTO_HEIGHT, pageWidth / aspect)
    const photoWidth = photoHeight * aspect
    const cardScale = Math.max(photoRect.width / photoWidth, photoRect.height / photoHeight)

    const pageHeight = PHOTO_HEIGHT - scrolled
    // The photo on the page moves slower than the page.
    const pageShift = scrolled / 2 - (scrolled * PHOTO_PARALLAX) / PHOTO_HEIGHT

    const frameStyle = useAnimatedStyle(() => {
        const p = progress.get()
        return {
            width: interpolate(p, [0, 1], [photoRect.width, pageWidth]),
            height: interpolate(p, [0, 1], [photoRect.height, pageHeight]),
            borderRadius: interpolate(p, [0, 1], [BORDER_RADIUS_M, 0]),
            backgroundColor: interpolateColor(p, [0, 1], colors),
            transform: [
                { translateX: interpolate(p, [0, 1], [photoRect.x, 0]) },
                { translateY: interpolate(p, [0, 1], [photoRect.y, 0]) },
            ],
        }
    })

    const photoStyle = useAnimatedStyle(() => {
        const p = progress.get()
        const width = interpolate(p, [0, 1], [photoRect.width, pageWidth])
        const height = interpolate(p, [0, 1], [photoRect.height, pageHeight])
        return {
            transform: [
                { translateX: (width - photoWidth) / 2 },
                { translateY: (height - photoHeight) / 2 + p * pageShift },
                { scale: interpolate(p, [0, 1], [cardScale, 1]) },
            ],
        }
    })

    // The round top of the page slides in under the photo.
    const lipStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: interpolate(progress.get(), [0, 1], [BORDER_RADIUS_XL, 0]) }],
    }))

    // Two titles on top of each other, each in its own size and line breaks:
    // they grow together while one fades into the other.
    const growth = PAGE_TITLE.fontSize / (titleStyle.fontSize ?? PAGE_TITLE.fontSize)

    const titleBoxStyle = useAnimatedStyle(() => {
        const p = progress.get()
        return {
            transform: [
                { translateX: interpolate(p, [0, 1], [titleRect.x, SPACING.l]) },
                { translateY: interpolate(p, [0, 1], [titleRect.y, pageHeight]) },
            ],
        }
    })
    const cardTitleStyle = useAnimatedStyle(() => {
        const p = progress.get()
        return {
            opacity: interpolate(p, [0.1, 0.5], [1, 0], Extrapolation.CLAMP),
            transform: [{ scale: interpolate(p, [0, 1], [1, growth]) }],
        }
    })
    const pageTitleStyle = useAnimatedStyle(() => {
        const p = progress.get()
        return {
            opacity: interpolate(p, [0, 0.4], [0, 1], Extrapolation.CLAMP),
            transform: [{ scale: interpolate(p, [0, 1], [1 / growth, 1]) }],
        }
    })

    return (
        <View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[StyleSheet.absoluteFill, !shown && styles.hidden]}
        >
            <Animated.View style={[styles.frame, frameStyle]}>
                {!!photo && (
                    <Animated.View style={[styles.corner, { width: photoWidth, height: photoHeight }, photoStyle]}>
                        <Image
                            source={photo}
                            contentFit="cover"
                            cachePolicy="memory-disk"
                            onDisplay={showFlight}
                            style={StyleSheet.absoluteFill}
                        />
                    </Animated.View>
                )}
                <Animated.View style={[styles.lip, { backgroundColor: vars.backgroundColor }, lipStyle]} />
            </Animated.View>

            <Animated.View style={[styles.corner, titleBoxStyle]}>
                <Animated.View style={[styles.title, { width: titleRect.width }, cardTitleStyle]}>
                    <Text numberOfLines={2} style={[styles.font, titleStyle, { color: vars.textColor }]}>
                        {card.title}
                    </Text>
                </Animated.View>
                <Animated.View style={[styles.title, { width: pageWidth - 2 * SPACING.l }, pageTitleStyle]}>
                    <Text style={[styles.font, PAGE_TITLE, { color: vars.textColor }]}>{card.title}</Text>
                </Animated.View>
            </Animated.View>
        </View>
    )
}

const styles = StyleSheet.create({
    hidden: {
        opacity: 0,
    },
    corner: {
        position: "absolute",
        top: 0,
        left: 0,
    },
    frame: {
        position: "absolute",
        top: 0,
        left: 0,
        overflow: "hidden",
        borderCurve: "continuous",
    },
    lip: {
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height: BORDER_RADIUS_XL,
        borderTopLeftRadius: BORDER_RADIUS_XL,
        borderTopRightRadius: BORDER_RADIUS_XL,
        borderCurve: "continuous",
    },
    title: {
        position: "absolute",
        top: 0,
        left: 0,
        transformOrigin: "0 0",
    },
    font: {
        fontFamily: DISPLAY_FONT,
        fontWeight: "700",
    },
})
