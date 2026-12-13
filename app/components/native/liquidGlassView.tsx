import { ReactNode, useSyncExternalStore } from "react"
import { AccessibilityInfo, StyleProp, View, ViewStyle } from "react-native"
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from "expo-glass-effect"

import useThemes from "@/hooks/themes/useThemes"

// Readability first: text sits on these surfaces, so both modes use the
// frosted "regular" glass (not "clear", which lets busy content right through)
// and push the tint towards the page color so labels keep their contrast.
//  - light: milky white tint, plus a faint grey fill and rim so the pill still
//    reads as a separate surface on a white page.
//  - dark: a strong black tint, which makes the glass noticeably darker so
//    white text stays crisp over photos and list rows.
const LIGHT_TINT = "rgba(255,255,255,0.55)"
const LIGHT_FILL = "rgba(0,0,0,0.04)"
const LIGHT_RIM = "rgba(0,0,0,0.12)"
const DARK_TINT = "rgba(0,0,0,0.45)"

// Dark mode is frameless: a dark rim reads as a black outline. Callers still
// declare borderWidth: 1, and React Native falls back to black for an unset
// borderColor, so it has to be cleared explicitly.
const NO_RIM = "transparent"

// Without liquid glass (Android, iOS < 26) GlassView renders a plain View, so
// the surface would be almost invisible. Same when the user turned on
// Reduce Transparency. Both get a solid surface instead.
const GLASS_SUPPORTED = isLiquidGlassAvailable() && isGlassEffectAPIAvailable()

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

type Props = {
    children: ReactNode
    style?: StyleProp<ViewStyle>
    isInteractive?: boolean
    /** Override the glass tint. */
    tintColor?: string
    /** Force a glass style instead of the default "regular". */
    effectStyle?: "clear" | "regular"
}

export default function LiquidGlassView({ children, style, isInteractive, tintColor, effectStyle }: Props) {
    const { appearance, vars } = useThemes()
    const reduce = useReduceTransparency()
    const isLight = appearance === "light"

    if (!GLASS_SUPPORTED || reduce) {
        return (
            <View
                style={[
                    {
                        backgroundColor: vars.secondaryBackgroundColor,
                        borderColor: isLight ? LIGHT_RIM : NO_RIM,
                    },
                    style,
                ]}
            >
                {children}
            </View>
        )
    }

    return (
        <GlassView
            glassEffectStyle={effectStyle ?? "regular"}
            tintColor={tintColor ?? (isLight ? LIGHT_TINT : DARK_TINT)}
            isInteractive={isInteractive}
            colorScheme={appearance}
            style={[isLight ? { backgroundColor: LIGHT_FILL, borderColor: LIGHT_RIM } : { borderColor: NO_RIM }, style]}
        >
            {children}
        </GlassView>
    )
}
