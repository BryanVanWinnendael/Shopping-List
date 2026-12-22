import { ReactNode } from "react"
import { Modal, StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native"
import Animated, { AnimatedStyle } from "react-native-reanimated"
import { X } from "lucide-react-native"
import { RoundButton } from "@/components/ui"
import useThemes from "@/hooks/themes/useThemes"
import { BORDER_RADIUS_XL, DISPLAY_FONT, SPACING } from "@/lib/theme"

type Props = {
    visible: boolean
    onClose: () => void
    animatedStyle: StyleProp<AnimatedStyle<StyleProp<ViewStyle>>>
    title: string
    subtitle?: string
    children: ReactNode
    /** Buttons pinned under the content. */
    actions?: ReactNode
    contentStyle?: StyleProp<ViewStyle>
}

/**
 * Centred settings dialog: a soft scrim, a cream card with 32 corners, a
 * rounded title and a quiet close button. The card pops in with the spring
 * from useModalAnimation; the native fade handles the scrim.
 */
export default function SettingsModal({
    visible,
    onClose,
    animatedStyle,
    title,
    subtitle,
    children,
    actions,
    contentStyle,
}: Props) {
    const { vars } = useThemes()

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <View style={[styles.overlay, { backgroundColor: `${vars.scrimColor}59` }]}>
                <Animated.View style={[styles.animated, animatedStyle]}>
                    <View
                        style={[styles.card, { backgroundColor: vars.backgroundColor }, vars.floatShadow, contentStyle]}
                    >
                        <View style={styles.header}>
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

                        {children}

                        {actions ? <View style={styles.actions}>{actions}</View> : null}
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
    animated: {
        width: "100%",
        maxWidth: 420,
        maxHeight: "90%",
    },
    card: {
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
    actions: {
        flexDirection: "row",
        gap: SPACING.m,
        marginTop: SPACING.xl,
    },
})
