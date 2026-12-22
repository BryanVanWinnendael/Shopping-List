import { StyleSheet, Text, View } from "react-native"
import { PressableScale } from "pressto"
import { CircleAlert, X } from "lucide-react-native"

import useThemes from "@/hooks/themes/useThemes"
import { BORDER_RADIUS_L } from "@/lib/theme"

type Props = {
    message: string | null
    onDismiss: () => void
}

/** A soft red pill above a form: gentle, readable, dismissable. */
export default function FormError({ message, onDismiss }: Props) {
    const { vars } = useThemes()

    if (!message) return null

    return (
        <View accessibilityRole="alert" style={[styles.banner, { backgroundColor: vars.dangerSoftColor }]}>
            <CircleAlert size={18} color={vars.dangerColor} strokeWidth={2.3} />
            <Text style={[styles.text, { color: vars.dangerColor }]} numberOfLines={3}>
                {message}
            </Text>
            <PressableScale
                onPress={onDismiss}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Dismiss error"
                style={styles.dismiss}
            >
                <X size={16} color={vars.dangerColor} strokeWidth={2.4} />
            </PressableScale>
        </View>
    )
}

const styles = StyleSheet.create({
    banner: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        minHeight: 44,
        paddingVertical: 10,
        paddingLeft: 14,
        paddingRight: 10,
        borderRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
        marginBottom: 10,
    },
    text: {
        flex: 1,
        fontSize: 14,
        lineHeight: 19,
        fontWeight: "600",
    },
    dismiss: {
        padding: 4,
    },
})
