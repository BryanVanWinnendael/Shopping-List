import { ReactNode, useEffect, useRef, useState } from "react"
import { LayoutChangeEvent, Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native"
import Animated, {
    Extrapolation,
    interpolate,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
} from "react-native-reanimated"
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler"
import { scheduleOnRN } from "react-native-worklets"
import { X } from "lucide-react-native"
import { RoundButton } from "@/components/ui"
import useThemes from "@/hooks/themes/useThemes"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_XL, DISPLAY_FONT, SPACING } from "@/lib/theme"

type Props = {
    visible: boolean
    onClose: () => void
    title: string
    subtitle?: string
    children: ReactNode
    /** Buttons pinned under the content. */
    actions?: ReactNode
}

// Critically damped, so the card glides to a stop without a bounce. Closing is quicker.
const OPEN_SPRING = { mass: 1, stiffness: 260, damping: 32.2 }
const CLOSE_SPRING = { mass: 1, stiffness: 420, damping: 41, overshootClamping: true }

/** Dragging further than this part of the card, or flicking that far, closes it. */
const DISMISS_FRACTION = 0.3
const FLICK_SECONDS = 0.15

/**
 * Settings dialog that slides up from the bottom edge and back down again. One
 * value, the card's distance from its open place, drives both the card and the
 * scrim on the UI thread, so a tap or a drag halfway simply turns it around.
 */
export default function SettingsModal({ visible, onClose, title, subtitle, children, actions }: Props) {
    const { vars } = useThemes()
    const { height: windowHeight } = useWindowDimensions()

    // Outlives `visible` until the card has slid away.
    const [mounted, setMounted] = useState(visible)
    if (visible && !mounted) setMounted(true)

    const latest = useRef({ visible, onClose })
    useEffect(() => {
        latest.current = { visible, onClose }
    })

    const isShown = useRef(false)
    const isLaidOut = useRef(false)

    const y = useSharedValue(windowHeight)
    const hiddenY = useSharedValue(windowHeight)
    const dragStart = useSharedValue(0)

    // Wait for both the native modal and the card's size: starting sooner would
    // play the first part of the slide before anything is on screen.
    const slideInWhenReady = () => {
        if (isShown.current && isLaidOut.current) y.set(withSpring(0, OPEN_SPRING))
    }

    const handleShow = () => {
        isShown.current = true
        slideInWhenReady()
    }

    const handleLayout = (event: LayoutChangeEvent) => {
        const distance = event.nativeEvent.layout.height + SPACING.m
        hiddenY.set(distance)
        if (isLaidOut.current) return

        isLaidOut.current = true
        y.set(distance)
        slideInWhenReady()
    }

    const unmount = () => {
        isShown.current = false
        isLaidOut.current = false
        setMounted(false)
    }

    const handleSlidOut = () => {
        // Opened again just as it finished closing.
        if (latest.current.visible) y.set(withSpring(0, OPEN_SPRING))
        else unmount()
    }

    const handleDraggedOut = () => {
        unmount()
        latest.current.onClose()
    }

    useEffect(() => {
        if (!mounted) return

        if (visible) {
            slideInWhenReady()
            return
        }

        y.set(
            withSpring(hiddenY.get(), CLOSE_SPRING, (finished) => {
                if (finished) scheduleOnRN(handleSlidOut)
            })
        )
        // Only a change of `visible` starts a slide.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [visible])

    // On the grabber and title only: the content has sliders, color wheels and lists of its own.
    const pan = Gesture.Pan()
        .activeOffsetY([-8, 8])
        .onStart(() => {
            dragStart.set(y.get())
        })
        .onUpdate((event) => {
            const next = dragStart.get() + event.translationY
            // Pulling up gives a little, then holds.
            y.set(next < 0 ? -SPACING.m * (1 - Math.exp(next / 60)) : next)
        })
        .onEnd((event) => {
            const projected = y.get() + event.velocityY * FLICK_SECONDS
            const velocity = event.velocityY

            if (projected > hiddenY.get() * DISMISS_FRACTION) {
                y.set(
                    withSpring(hiddenY.get(), { ...CLOSE_SPRING, velocity }, (finished) => {
                        if (finished) scheduleOnRN(handleDraggedOut)
                    })
                )
            } else {
                y.set(withSpring(0, { ...OPEN_SPRING, velocity }))
            }
        })

    const cardStyle = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }))
    const scrimStyle = useAnimatedStyle(() => ({
        opacity: interpolate(y.get(), [0, hiddenY.get()], [1, 0], Extrapolation.CLAMP),
    }))

    return (
        <Modal
            visible={mounted}
            transparent
            statusBarTranslucent
            animationType="none"
            onShow={handleShow}
            onRequestClose={onClose}
        >
            <GestureHandlerRootView style={styles.overlay}>
                <Animated.View
                    style={[StyleSheet.absoluteFill, { backgroundColor: `${vars.scrimColor}59` }, scrimStyle]}
                >
                    <Pressable onPress={onClose} accessibilityLabel="Close" style={StyleSheet.absoluteFill} />
                </Animated.View>

                <Animated.View
                    onLayout={handleLayout}
                    accessibilityViewIsModal
                    style={[styles.card, { backgroundColor: vars.backgroundColor }, vars.floatShadow, cardStyle]}
                >
                    <GestureDetector gesture={pan}>
                        <View collapsable={false} style={styles.handleArea}>
                            <View style={[styles.grabber, { backgroundColor: vars.secondaryBorderColor }]} />

                            <View style={[styles.header, !subtitle && styles.headerCentered]}>
                                <View style={styles.headerText}>
                                    <Text accessibilityRole="header" style={[styles.title, { color: vars.textColor }]}>
                                        {title}
                                    </Text>
                                    {subtitle ? (
                                        <Text style={[styles.subtitle, { color: vars.secondaryTextColor }]}>
                                            {subtitle}
                                        </Text>
                                    ) : null}
                                </View>

                                <RoundButton Icon={X} label="Close" onPress={onClose} size={40} />
                            </View>
                        </View>
                    </GestureDetector>

                    {children}

                    {actions ? <View style={styles.actions}>{actions}</View> : null}
                </Animated.View>
            </GestureHandlerRootView>
        </Modal>
    )
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: "flex-end",
        alignItems: "center",
        paddingHorizontal: SPACING.m,
        paddingBottom: SPACING.m,
    },
    card: {
        width: "100%",
        maxWidth: 420,
        maxHeight: "88%",
        borderRadius: BORDER_RADIUS_XL,
        borderCurve: "continuous",
        padding: SPACING.xl,
        paddingTop: 0,
    },
    // Out to the card's edges, so the whole top of it can be grabbed.
    handleArea: {
        marginHorizontal: -SPACING.xl,
        paddingHorizontal: SPACING.xl,
        paddingTop: SPACING.s,
    },
    grabber: {
        alignSelf: "center",
        width: 36,
        height: 5,
        marginBottom: SPACING.m,
        borderRadius: BORDER_RADIUS_FULL,
    },
    header: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: SPACING.m,
    },
    headerCentered: {
        alignItems: "center",
    },
    headerText: {
        flex: 1,
    },
    title: {
        fontFamily: DISPLAY_FONT,
        fontSize: 24,
        fontWeight: "800",
        letterSpacing: -0.4,
    },
    subtitle: {
        marginTop: 4,
        fontSize: 15,
    },
    actions: {
        flexDirection: "row",
        gap: SPACING.m,
        marginTop: SPACING.xl,
    },
})
