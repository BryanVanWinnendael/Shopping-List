import { ReactNode, useEffect, useRef } from "react"
import { AccessibilityActionEvent, StyleProp, StyleSheet, useWindowDimensions, View, ViewStyle } from "react-native"
import Animated, {
    AnimatedStyle,
    SharedValue,
    useAnimatedStyle,
    useDerivedValue,
    useSharedValue,
    withSpring,
    withTiming,
} from "react-native-reanimated"
import { GestureDetector } from "react-native-gesture-handler"
import { scheduleOnRN } from "react-native-worklets"
import { LinearGradient } from "expo-linear-gradient"
import { PressableScale } from "pressto"
import { Check } from "lucide-react-native"
import * as Haptics from "expo-haptics"
import useScrub, { THUMB_SIZE } from "@/components/color-picker/useScrub"
import useThemes from "@/hooks/themes/useThemes"
import { hexToHsv, hsvToHex, onColor } from "@/lib/color"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_M, COLOR_PRESETS, MOTION, SPACING } from "@/lib/theme"

type Preset = { name: string; hex: string }

type Props = {
    value: string
    /** Called with #RRGGBB when a color is picked: on a tap, or when a drag ends. */
    onChange: (hex: string) => void
    /** Ready-made colors, in two rows of six. */
    presets?: readonly Preset[]
    /** Shows the color where it will be used. Follows the finger, so read it in an animated style. */
    renderPreview: (color: SharedValue<string>) => ReactNode
}

const GLIDE = { duration: 360, dampingRatio: 1 }
const CHECK_SPRING = { duration: 300, dampingRatio: 0.7 }

const HUES = ["#FF0000", "#FFFF00", "#00FF00", "#00FFFF", "#0000FF", "#FF00FF", "#FF0000"] as const
const WHITE_FADE = ["#FFFFFF", "#FFFFFF00"] as const
const BLACK_FADE = ["#00000000", "#000000"] as const

const SWATCH_SIZE = 44
const SMALL_SCREEN_HEIGHT = 720

/**
 * Color picker: ready-made colors first, then a shade area and a hue bar for
 * anything else. The color lives in three shared values, so dragging never
 * renders React; the app only hears about it once a color is picked.
 */
export default function ColorPicker({ value, onChange, presets = COLOR_PRESETS, renderPreview }: Props) {
    const swatchRows = [presets.slice(0, 6), presets.slice(6)]
    const { height: windowHeight } = useWindowDimensions()

    const initial = hexToHsv(value)
    const hue = useSharedValue(initial.h)
    const saturation = useSharedValue(initial.s)
    // Brightness upside down: 0 at the top of the shade area, like its thumb.
    const shade = useSharedValue(1 - initial.v)
    const selected = useSharedValue(value.toUpperCase())

    const color = useDerivedValue(() => hsvToHex(hue.get(), saturation.get(), 1 - shade.get()))
    const pureHue = useDerivedValue(() => hsvToHex(hue.get(), 1, 1))

    const lastPicked = useRef(value.toUpperCase())

    const glideTo = (hex: string) => {
        const next = hexToHsv(hex)
        // Greys have no hue of their own; leave the bar where it is.
        if (next.s > 0) hue.set(withSpring(next.h, GLIDE))
        saturation.set(withSpring(next.s, GLIDE))
        shade.set(withSpring(1 - next.v, GLIDE))
        selected.set(hex.toUpperCase())
    }

    const pick = (hex: string) => {
        lastPicked.current = hex
        onChange(hex)
    }

    const pickDragged = (hex: string) => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
        pick(hex)
    }

    // Changed from outside, by a reset for example.
    useEffect(() => {
        const hex = value.toUpperCase()
        if (hex === lastPicked.current) return

        lastPicked.current = hex
        glideTo(hex)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value])

    const clearSelected = () => {
        "worklet"
        selected.set("")
    }

    const shadeArea = useScrub({
        x: saturation,
        y: shade,
        onStart: clearSelected,
        onEnd: (s, dark) => {
            "worklet"
            const hex = hsvToHex(hue.get(), s, 1 - dark)
            selected.set(hex)
            scheduleOnRN(pickDragged, hex)
        },
    })

    const barY = useSharedValue(0)
    const hueBar = useScrub({
        x: hue,
        y: barY,
        onStart: clearSelected,
        onEnd: (h) => {
            "worklet"
            const hex = hsvToHex(h, saturation.get(), 1 - shade.get())
            selected.set(hex)
            scheduleOnRN(pickDragged, hex)
        },
    })

    // VoiceOver can't drag, so the same three values also move in steps.
    const step = (target: SharedValue<number>, amount: number) => {
        const next = Math.min(Math.max(target.get() + amount, 0), 1)
        const at = (current: SharedValue<number>) => (current === target ? next : current.get())
        const hex = hsvToHex(at(hue), at(saturation), 1 - at(shade))

        target.set(withTiming(next, { duration: MOTION.state }))
        selected.set(hex)
        pick(hex)
    }

    const handleShadeAction = ({ nativeEvent }: AccessibilityActionEvent) => {
        if (nativeEvent.actionName === "increment") step(shade, -0.1)
        if (nativeEvent.actionName === "decrement") step(shade, 0.1)
        if (nativeEvent.actionName === "vivid") step(saturation, 0.1)
        if (nativeEvent.actionName === "soft") step(saturation, -0.1)
    }

    const shadeFill = useAnimatedStyle(() => ({ backgroundColor: pureHue.get() }))
    const colorFill = useAnimatedStyle(() => ({ backgroundColor: color.get() }))

    return (
        <View style={styles.container}>
            {renderPreview(color)}

            <View style={styles.swatches}>
                {swatchRows.map((row, index) => (
                    <View key={index} style={styles.swatchRow}>
                        {row.map((preset) => (
                            <PresetSwatch
                                key={preset.hex}
                                name={preset.name}
                                hex={preset.hex}
                                isSelected={preset.hex === value.toUpperCase()}
                                selected={selected}
                                onPress={() => {
                                    glideTo(preset.hex)
                                    pick(preset.hex)
                                }}
                            />
                        ))}
                    </View>
                ))}
            </View>

            <GestureDetector gesture={shadeArea.gesture}>
                <View
                    collapsable={false}
                    onLayout={shadeArea.onLayout}
                    accessible
                    accessibilityRole="adjustable"
                    accessibilityLabel="Shade"
                    accessibilityHint="Swipe up or down to change the brightness"
                    accessibilityActions={[
                        { name: "increment", label: "Lighter" },
                        { name: "decrement", label: "Darker" },
                        { name: "vivid", label: "More vivid" },
                        { name: "soft", label: "Softer" },
                    ]}
                    onAccessibilityAction={handleShadeAction}
                    style={{ height: windowHeight < SMALL_SCREEN_HEIGHT ? 104 : 164 }}
                >
                    <Animated.View style={[styles.shadeFill, shadeFill]}>
                        <LinearGradient
                            colors={WHITE_FADE}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={StyleSheet.absoluteFill}
                        />
                        <LinearGradient colors={BLACK_FADE} style={StyleSheet.absoluteFill} />
                    </Animated.View>

                    <Thumb positionStyle={shadeArea.thumbStyle} fillStyle={colorFill} />
                </View>
            </GestureDetector>

            <GestureDetector gesture={hueBar.gesture}>
                <View
                    collapsable={false}
                    onLayout={hueBar.onLayout}
                    hitSlop={{ top: SPACING.s, bottom: SPACING.s }}
                    accessible
                    accessibilityRole="adjustable"
                    accessibilityLabel="Hue"
                    accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
                    onAccessibilityAction={({ nativeEvent }) =>
                        step(hue, nativeEvent.actionName === "increment" ? 0.04 : -0.04)
                    }
                    style={styles.hueBar}
                >
                    <LinearGradient
                        colors={HUES}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.hueGradient}
                    />

                    <Thumb positionStyle={hueBar.thumbStyle} fillStyle={shadeFill} />
                </View>
            </GestureDetector>
        </View>
    )
}

function Thumb({
    positionStyle,
    fillStyle,
}: {
    positionStyle: StyleProp<AnimatedStyle<ViewStyle>>
    fillStyle: StyleProp<AnimatedStyle<ViewStyle>>
}) {
    return (
        <Animated.View pointerEvents="none" style={[styles.thumb, positionStyle]}>
            <Animated.View style={[styles.thumbFill, fillStyle]} />
        </Animated.View>
    )
}

function PresetSwatch({
    name,
    hex,
    isSelected,
    selected,
    onPress,
}: {
    name: string
    hex: string
    isSelected: boolean
    selected: SharedValue<string>
    onPress: () => void
}) {
    const { vars } = useThemes()

    const checkStyle = useAnimatedStyle(() => {
        const isOn = selected.get() === hex
        return {
            opacity: withTiming(isOn ? 1 : 0, { duration: MOTION.press }),
            transform: [{ scale: withSpring(isOn ? 1 : 0.4, CHECK_SPRING) }],
        }
    })

    return (
        <PressableScale
            onPress={onPress}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityLabel={name}
            accessibilityState={{ selected: isSelected }}
            style={[styles.swatch, { backgroundColor: hex, borderColor: vars.secondaryBorderColor }]}
        >
            <Animated.View style={checkStyle}>
                <Check size={22} strokeWidth={3} color={onColor(hex)} />
            </Animated.View>
        </PressableScale>
    )
}

const styles = StyleSheet.create({
    container: {
        marginTop: SPACING.l,
        gap: SPACING.l,
    },
    swatches: {
        gap: SPACING.m,
    },
    swatchRow: {
        flexDirection: "row",
        justifyContent: "space-between",
    },
    swatch: {
        width: SWATCH_SIZE,
        height: SWATCH_SIZE,
        borderRadius: BORDER_RADIUS_FULL,
        // Keeps a swatch visible on a background of the same color.
        borderWidth: StyleSheet.hairlineWidth,
        alignItems: "center",
        justifyContent: "center",
    },
    shadeFill: {
        ...StyleSheet.absoluteFill,
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
        overflow: "hidden",
    },
    // Both ends of the rainbow are red, so the bar is red outside the thumb's reach.
    hueBar: {
        height: THUMB_SIZE,
        borderRadius: BORDER_RADIUS_FULL,
        backgroundColor: HUES[0],
    },
    hueGradient: {
        position: "absolute",
        top: 0,
        bottom: 0,
        left: THUMB_SIZE / 2,
        right: THUMB_SIZE / 2,
    },
    thumb: {
        position: "absolute",
        top: 0,
        left: 0,
        width: THUMB_SIZE,
        height: THUMB_SIZE,
        borderRadius: BORDER_RADIUS_FULL,
        padding: 4,
        backgroundColor: "#FFFFFF",
        shadowColor: "#000000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 5,
        elevation: 4,
    },
    thumbFill: {
        flex: 1,
        borderRadius: BORDER_RADIUS_FULL,
    },
})
