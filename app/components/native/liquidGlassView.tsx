import { ReactNode, useSyncExternalStore } from "react"
import { AccessibilityInfo, Platform, StyleProp, StyleSheet, View, ViewStyle } from "react-native"
import { BlurView } from "expo-blur"

import useThemes from "@/hooks/themes/useThemes"

type Props = {
    children: ReactNode
    style?: StyleProp<ViewStyle>
    /** Kept for API compatibility with the old system-glass surface; no effect. */
    isInteractive?: boolean
    /** Paint a solid colour instead of the frosted glass (e.g. a filled accent FAB). */
    tintColor?: string
    /** Kept for API compatibility with the old system-glass surface; no effect. */
    effectStyle?: "clear" | "regular"
}

// Plouto's tab-bar glass: a real blur with a mostly opaque tint on top, so
// labels stay crisp over busy rows while content still shows through softly.
// The tint is the card surface (white in light), not the cream page: cream
// glass vanished against the cream ground and the white cards alike. A visible
// rim and a deeper shadow than the cards lift it off whatever is underneath.
const BLUR_INTENSITY = 50
const TINT_ALPHA_LIGHT = "C7" // ~78 %
const TINT_ALPHA_DARK = "D1" // ~82 %
const RIM_LIGHT = "rgba(31,42,34,0.10)"
const RIM_DARK = "rgba(255,255,255,0.12)"
const GLASS_SHADOW_LIGHT = {
    shadowColor: "#3B2F1E",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 6,
}
const GLASS_SHADOW_DARK = {
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 18,
    elevation: 6,
}

// Android's blur is experimental and costly, and Reduce Transparency asks for
// none: both get the solid surface instead.
const BLUR_SUPPORTED = Platform.OS === "ios"

let reduceTransparency = false
const listeners = new Set<() => void>()

AccessibilityInfo.isReduceTransparencyEnabled().then((enabled) => {
    reduceTransparency = enabled
    listeners.forEach((listener) => listener())
})
AccessibilityInfo.addEventListener("reduceTransparencyChanged", (enabled) => {
    reduceTransparency = enabled
    listeners.forEach((listener) => listener())
})

const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
}

function useReduceTransparency() {
    return useSyncExternalStore(subscribe, () => reduceTransparency)
}

/**
 * Floating surface for docked bars, FABs, pills and the header controls:
 * frosted glass in the garden palette. The caller's style sets the shape
 * (size, radius, padding); the glass layer follows its corner radius, so the
 * view itself doesn't need `overflow: "hidden"` and keeps its shadow.
 */
export default function LiquidGlassView({ children, style, tintColor }: Props) {
    const { vars, isLight, appearance } = useThemes()
    const reduce = useReduceTransparency()

    const flat = StyleSheet.flatten(style) ?? {}
    const radius = {
        borderRadius: flat.borderRadius,
        borderTopLeftRadius: flat.borderTopLeftRadius,
        borderTopRightRadius: flat.borderTopRightRadius,
        borderBottomLeftRadius: flat.borderBottomLeftRadius,
        borderBottomRightRadius: flat.borderBottomRightRadius,
    }

    const solid = !!tintColor || !BLUR_SUPPORTED || reduce

    return (
        <View
            style={[
                {
                    backgroundColor: solid ? (tintColor ?? vars.surfaceColor) : "transparent",
                    borderColor: solid && tintColor ? "transparent" : isLight ? RIM_LIGHT : RIM_DARK,
                },
                isLight ? GLASS_SHADOW_LIGHT : GLASS_SHADOW_DARK,
                style,
                // A 1pt rim on every glass surface, whatever width the caller declared.
                { borderWidth: solid && tintColor ? 0 : 1 },
            ]}
        >
            {!solid && (
                <View pointerEvents="none" style={[StyleSheet.absoluteFill, radius, styles.clip]}>
                    <BlurView intensity={BLUR_INTENSITY} tint={appearance} style={StyleSheet.absoluteFill} />
                    <View
                        style={[
                            StyleSheet.absoluteFill,
                            {
                                backgroundColor: `${vars.surfaceColor}${isLight ? TINT_ALPHA_LIGHT : TINT_ALPHA_DARK}`,
                            },
                        ]}
                    />
                </View>
            )}
            {children}
        </View>
    )
}

const styles = StyleSheet.create({
    clip: {
        overflow: "hidden",
    },
})
