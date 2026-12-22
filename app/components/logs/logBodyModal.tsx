import { useEffect, useMemo, useRef } from "react"
import { Modal, Platform, ScrollView, StyleSheet, Text, View } from "react-native"
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated"
import { X } from "lucide-react-native"
import { PillButton, RoundButton } from "@/components/ui"
import useThemes from "@/hooks/themes/useThemes"
import { BORDER_RADIUS_M, BORDER_RADIUS_XL, DISPLAY_FONT, SPACING } from "@/lib/theme"

type Props = {
    body: string | null
    title?: string
    onClose: () => void
}

const HIDDEN_SCALE = 0.96
const CLOSE_DURATION = 110

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1)
const OPEN_FADE = { duration: 140, easing: EASE_OUT }
const OPEN_SPRING = { duration: 300, dampingRatio: 0.8 }
// Ease-out on exit too: ease-in starts slow, which reads as lag right after the tap.
const CLOSE_FADE = { duration: CLOSE_DURATION, easing: EASE_OUT }
const CLOSE_SCALE = { duration: CLOSE_DURATION, easing: EASE_OUT }

const MONO_FONT = Platform.OS === "ios" ? "Menlo" : "monospace"

function formatBody(body: string | null) {
    if (!body) return ""

    try {
        return JSON.stringify(JSON.parse(body), null, 2)
    } catch {
        return body
    }
}

export default function LogBodyModal({ body, title = "Body", onClose }: Props) {
    const { vars } = useThemes()

    const scale = useSharedValue(HIDDEN_SCALE)
    const opacity = useSharedValue(0)
    const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

    const prettyBody = useMemo(() => formatBody(body), [body])

    useEffect(() => {
        if (body) {
            opacity.set(withTiming(1, OPEN_FADE))
            scale.set(withSpring(1, OPEN_SPRING))
        } else {
            // Reset so the next open always starts from the hidden state,
            // even if the parent cleared `body` without going through close().
            opacity.set(0)
            scale.set(HIDDEN_SCALE)
        }
    }, [body, opacity, scale])

    useEffect(() => {
        return () => {
            if (closeTimer.current) clearTimeout(closeTimer.current)
        }
    }, [])

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.get() }],
        opacity: opacity.get(),
    }))

    const scrimStyle = useAnimatedStyle(() => ({
        opacity: opacity.get(),
    }))

    const close = () => {
        // Ignore repeated taps while the close animation is running.
        if (closeTimer.current) return

        opacity.set(withTiming(0, CLOSE_FADE))
        scale.set(withTiming(HIDDEN_SCALE, CLOSE_SCALE))

        closeTimer.current = setTimeout(() => {
            closeTimer.current = null
            onClose()
        }, CLOSE_DURATION)
    }

    return (
        <Modal visible={body !== null} transparent animationType="none" onRequestClose={close}>
            <View style={styles.overlay}>
                <Animated.View
                    pointerEvents="none"
                    style={[StyleSheet.absoluteFill, { backgroundColor: `${vars.scrimColor}59` }, scrimStyle]}
                />

                <Animated.View style={[styles.animatedModal, animatedStyle]}>
                    <View style={[styles.content, { backgroundColor: vars.backgroundColor }, vars.floatShadow]}>
                        <View style={styles.header}>
                            <View style={styles.headerText}>
                                <Text accessibilityRole="header" style={[styles.title, { color: vars.textColor }]}>
                                    {title}
                                </Text>
                                <Text style={[styles.subtitle, { color: vars.secondaryTextColor }]}>
                                    Decompressed payload
                                </Text>
                            </View>

                            <RoundButton Icon={X} label="Close" onPress={close} size={40} />
                        </View>

                        <ScrollView
                            style={styles.scrollView}
                            contentContainerStyle={styles.scrollContent}
                            showsVerticalScrollIndicator={false}
                        >
                            <View style={[styles.codeContainer, { backgroundColor: vars.secondaryBackgroundColor }]}>
                                <Text selectable style={[styles.code, { color: vars.textColor }]}>
                                    {prettyBody}
                                </Text>
                            </View>
                        </ScrollView>

                        <PillButton label="Done" onPress={close} style={styles.doneButton} />
                    </View>
                </Animated.View>
            </View>
        </Modal>
    )
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: SPACING.l,
    },
    animatedModal: {
        width: "100%",
        maxWidth: 500,
        maxHeight: "85%",
    },
    content: {
        width: "100%",
        maxHeight: "100%",
        borderRadius: BORDER_RADIUS_XL,
        borderCurve: "continuous",
        padding: SPACING.xl,
    },
    header: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: SPACING.m,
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
    scrollView: {
        marginTop: SPACING.l,
        flexGrow: 0,
        flexShrink: 1,
    },
    scrollContent: {
        paddingBottom: SPACING.xs,
    },
    codeContainer: {
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
        padding: SPACING.l,
    },
    code: {
        fontFamily: MONO_FONT,
        fontSize: 13,
        lineHeight: 20,
    },
    doneButton: {
        marginTop: SPACING.l,
    },
})
