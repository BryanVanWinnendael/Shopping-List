import { ActivityIndicator, StyleSheet, Text } from "react-native"
import { PressableScale } from "pressto"
import { X } from "lucide-react-native"
import useThemes from "@/hooks/themes/useThemes"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_M, DISPLAY_FONT, SHEET_CTA_HEIGHT, SPACING } from "@/lib/theme"

/**
 * Small pieces shared by the create and update recipe forms, so both sheets
 * read the same: quiet filled inputs, sentence-case labels, a round remove
 * button and the pill CTA with a loading state.
 */

/** Inputs sit on the quiet fill with 18 corners and no border. */
export function useInputStyle() {
    const { vars } = useThemes()

    return [
        formStyles.input,
        {
            color: vars.textColor,
            backgroundColor: vars.secondaryBackgroundColor,
        },
    ]
}

export function FieldLabel({ label, required }: { label: string; required?: boolean }) {
    const { vars } = useThemes()

    return (
        <Text style={[formStyles.label, { color: vars.textColor }]}>
            {label}
            {required ? <Text style={{ color: vars.dangerColor }}> *</Text> : null}
        </Text>
    )
}

/** Round surface button with an X, floating on a corner of an image or card. */
export function RemoveButton({ onPress, label, size = 30 }: { onPress: () => void; label: string; size?: number }) {
    const { vars } = useThemes()

    return (
        <PressableScale
            onPress={onPress}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={label}
            style={[
                formStyles.remove,
                { width: size, height: size, backgroundColor: vars.surfaceColor },
                vars.floatShadow,
            ]}
        >
            <X size={size * 0.5} strokeWidth={2.4} color={vars.textColor} />
        </PressableScale>
    )
}

/** The sheet's primary pill CTA; shows a spinner while the request runs. */
export function SubmitButton({ label, loading, onPress }: { label: string; loading: boolean; onPress: () => void }) {
    const { vars } = useThemes()

    return (
        <PressableScale
            enabled={!loading}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ busy: loading }}
            style={[formStyles.submit, { backgroundColor: vars.accentColor }, vars.floatShadow]}
        >
            {loading ? (
                <ActivityIndicator color={vars.onAccentColor} />
            ) : (
                <Text style={[formStyles.submitText, { color: vars.onAccentColor }]}>{label}</Text>
            )}
        </PressableScale>
    )
}

export const formStyles = StyleSheet.create({
    input: {
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
        paddingHorizontal: 16,
        paddingVertical: 13,
        fontSize: 16,
    },
    label: {
        fontWeight: "600",
        fontSize: 15,
        marginBottom: SPACING.s,
    },
    remove: {
        borderRadius: BORDER_RADIUS_FULL,
        justifyContent: "center",
        alignItems: "center",
    },
    submit: {
        minHeight: SHEET_CTA_HEIGHT,
        borderRadius: BORDER_RADIUS_FULL,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: SPACING.l,
    },
    submitText: {
        fontFamily: DISPLAY_FONT,
        fontWeight: "700",
        fontSize: 17,
    },
})
