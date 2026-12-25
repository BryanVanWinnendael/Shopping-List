import { ReactNode } from "react"
import { StyleSheet, Text, View } from "react-native"
import useThemes from "@/theme/useThemes"
import { BORDER_RADIUS_L, DISPLAY_FONT, SPACING } from "@/theme/tokens"

type Props = {
    text1?: string
    text2?: string
    /** Field color of the card (a garden tint or the soft danger field). */
    backgroundColor: string
    /** The small mascot, or a spinner while something is still in progress. */
    leading: ReactNode
    /** A button at the end. */
    action?: ReactNode
}

/** Shared toast shape: a tinted card with the small mascot, a rounded title and a muted line. */
export default function ToastCard({ text1, text2, backgroundColor, leading, action }: Props) {
    const { vars } = useThemes()

    return (
        <View
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={[styles.container, { backgroundColor }, vars.floatShadow]}
        >
            <View style={styles.leading}>{leading}</View>
            <View style={styles.textWrap}>
                <Text style={[styles.title, { color: vars.textColor }]} numberOfLines={1}>
                    {text1}
                </Text>
                {!!text2 && (
                    <Text style={[styles.subtitle, { color: vars.secondaryTextColor }]} numberOfLines={2}>
                        {text2}
                    </Text>
                )}
            </View>
            {action}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        paddingVertical: SPACING.s + 2,
        paddingLeft: SPACING.m,
        paddingRight: SPACING.l + 2,
        borderRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
        alignSelf: "center",
        maxWidth: "92%",
        minWidth: 200,
    },
    leading: {
        width: 36,
        alignItems: "center",
        justifyContent: "center",
    },
    textWrap: {
        flexShrink: 1,
    },
    title: {
        fontFamily: DISPLAY_FONT,
        fontWeight: "700",
        fontSize: 16,
    },
    subtitle: {
        fontSize: 14,
        marginTop: 1,
    },
})
