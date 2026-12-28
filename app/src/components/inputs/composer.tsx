import { ReactNode, Ref } from "react"
import { ActivityIndicator, StyleSheet, TextInput, TextInputInstance, TextInputProps, View } from "react-native"
import Animated, { useAnimatedStyle, withTiming } from "react-native-reanimated"
import { ArrowUp, Square } from "lucide-react-native"
import { PressableScale } from "pressto"
import LiquidGlassView from "@/components/liquidGlassView"
import useThemes from "@/theme/useThemes"
import {
    BAR_FONT_SIZE,
    BAR_PADDING_H,
    BORDER_RADIUS_FULL,
    COMPOSER_BUTTON_INSET,
    COMPOSER_BUTTON_SIZE,
    COMPOSER_MIN_HEIGHT,
    COMPOSER_SEND_SIZE,
    DOCK_BOTTOM,
    DOCK_SIDE,
    MOTION,
    SPACING,
} from "@/theme/tokens"

type Props = Omit<TextInputProps, "style"> & {
    inputRef?: Ref<TextInputInstance>
    /** A round control at the start of the bar, COMPOSER_BUTTON_SIZE big. */
    leading?: ReactNode
    onSend: () => void
    sendLabel: string
    canSend: boolean
    loading: boolean
    /** Turns the send button into a stop button while loading. */
    onStop?: () => void
}

const EMPTY_OPACITY = 0.45

/**
 * The docked bar you type and send with: shopping list, weekly list and
 * assistant. The send button always wears the accent, softer while there is
 * nothing to send.
 */
export default function Composer({
    inputRef,
    leading,
    onSend,
    sendLabel,
    canSend,
    loading,
    onStop,
    ...inputProps
}: Props) {
    const { vars, appearance } = useThemes()

    const stop = loading ? onStop : undefined
    const enabled = !!stop || (canSend && !loading)
    const isFilled = canSend || loading

    const sendStyle = useAnimatedStyle(() => ({
        opacity: withTiming(isFilled ? 1 : EMPTY_OPACITY, { duration: MOTION.press }),
    }))

    return (
        <View style={styles.container}>
            <LiquidGlassView style={[styles.bar, !leading && styles.barWithoutLeading]}>
                {/* Above the text field, so a menu can open out of it. */}
                {leading ? <View style={styles.leading}>{leading}</View> : null}

                <TextInput
                    ref={inputRef}
                    keyboardAppearance={appearance}
                    placeholderTextColor={vars.secondaryTextColor}
                    selectionColor={vars.accentColor}
                    {...inputProps}
                    style={[styles.input, { color: vars.textColor }]}
                />

                <Animated.View style={[styles.sendWrapper, sendStyle]}>
                    <PressableScale
                        onPress={stop ?? onSend}
                        enabled={enabled}
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel={stop ? "Stop" : sendLabel}
                        accessibilityState={{ disabled: !enabled, busy: loading }}
                        style={[styles.send, { backgroundColor: vars.accentColor }]}
                    >
                        {stop ? (
                            <Square size={14} color={vars.onAccentColor} fill={vars.onAccentColor} />
                        ) : loading ? (
                            <ActivityIndicator size="small" color={vars.onAccentColor} />
                        ) : (
                            <ArrowUp size={20} color={vars.onAccentColor} strokeWidth={2.6} />
                        )}
                    </PressableScale>
                </Animated.View>
            </LiquidGlassView>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: DOCK_SIDE,
        paddingBottom: DOCK_BOTTOM,
    },
    // No overflow clipping here, so the floating surface keeps its shadow.
    bar: {
        flexDirection: "row",
        // The buttons stay on the last line when the text wraps.
        alignItems: "flex-end",
        minHeight: COMPOSER_MIN_HEIGHT,
        maxHeight: 120,
        borderRadius: COMPOSER_MIN_HEIGHT / 2,
        borderCurve: "continuous",
        // The glass draws a 1pt rim inside these.
        paddingLeft: COMPOSER_BUTTON_INSET - 1,
        paddingRight: (COMPOSER_MIN_HEIGHT - COMPOSER_SEND_SIZE) / 2 - 1,
        paddingVertical: COMPOSER_BUTTON_INSET - 1,
    },
    barWithoutLeading: {
        paddingLeft: BAR_PADDING_H - SPACING.s,
    },
    leading: {
        width: COMPOSER_BUTTON_SIZE,
        height: COMPOSER_BUTTON_SIZE,
        zIndex: 100,
    },
    input: {
        flex: 1,
        minHeight: COMPOSER_BUTTON_SIZE,
        maxHeight: 108,
        marginLeft: SPACING.s,
        paddingTop: 10,
        paddingBottom: 9,
        paddingHorizontal: 2,
        fontSize: BAR_FONT_SIZE,
        fontWeight: "400",
    },
    sendWrapper: {
        marginLeft: SPACING.s,
        marginBottom: (COMPOSER_BUTTON_SIZE - COMPOSER_SEND_SIZE) / 2,
    },
    send: {
        width: COMPOSER_SEND_SIZE,
        height: COMPOSER_SEND_SIZE,
        borderRadius: BORDER_RADIUS_FULL,
        alignItems: "center",
        justifyContent: "center",
    },
})
