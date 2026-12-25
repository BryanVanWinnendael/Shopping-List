import { ReactNode } from "react"
import { StyleProp, StyleSheet, ViewStyle } from "react-native"
import Animated, { FadeOut } from "react-native-reanimated"
import { SPACING } from "@/theme/tokens"
import useThemes from "@/theme/useThemes"

const FADE_OUT = FadeOut.duration(220)

type Props = {
    /** Where the content of the screen starts. */
    top: number
    /** Skeletons with the sizes of the real content, so nothing jumps when they make way for it. */
    children: ReactNode
    style?: StyleProp<ViewStyle>
}

/** Lies over a screen while it loads, and fades away when the content is there. See useDrawerSettled. */
export default function ScreenPlaceholder({ top, children, style }: Props) {
    const { vars } = useThemes()

    return (
        <Animated.View
            exiting={FADE_OUT}
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[styles.overlay, { paddingTop: top, backgroundColor: vars.backgroundColor }, style]}
        >
            {children}
        </Animated.View>
    )
}

const styles = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFill,
        paddingHorizontal: SPACING.l,
        overflow: "hidden",
    },
})
