import { ActivityIndicator, StyleSheet, Text } from "react-native"
import { PressableScale } from "pressto"
import { Trash2 } from "lucide-react-native"
import { ToastConfig } from "react-native-toast-message"
import { MascotArt } from "@/components/mascotArt"
import ToastCard from "@/components/toasts/toastCard"
import useThemes from "@/theme/useThemes"
import { BORDER_RADIUS_FULL, DISPLAY_FONT, SPACING } from "@/theme/tokens"

type Props = {
    text1?: string
    text2?: string
}

function SuccessToast(props: Props) {
    const { vars } = useThemes()
    // "Saving Recipe..." is still busy.
    const isLoading = props.text1?.includes("...")

    return (
        <ToastCard
            {...props}
            backgroundColor={vars.tints.mint}
            leading={
                isLoading ? (
                    <ActivityIndicator size="small" color={vars.dots.mint} />
                ) : (
                    <MascotArt mood="happy" size={32} />
                )
            }
        />
    )
}

function ErrorToast(props: Props) {
    const { vars } = useThemes()

    return <ToastCard {...props} backgroundColor={vars.dangerSoftColor} leading={<MascotArt mood="sad" size={32} />} />
}

function UndoToast({ text1, onUndo }: { text1?: string; onUndo: () => void }) {
    const { vars } = useThemes()

    return (
        <ToastCard
            text1={text1}
            backgroundColor={vars.tints.butter}
            leading={<Trash2 size={20} color={vars.dots.butter} strokeWidth={2.3} />}
            action={
                <PressableScale
                    onPress={onUndo}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={`Undo, ${text1}`}
                    style={[styles.undo, { backgroundColor: vars.accentColor }]}
                >
                    <Text style={[styles.undoText, { color: vars.onAccentColor }]}>Undo</Text>
                </PressableScale>
            }
        />
    )
}

/** The types that `Toast.show` takes. */
export const TOAST_CONFIG: ToastConfig = {
    success: ({ text1, text2 }) => <SuccessToast text1={text1} text2={text2} />,
    error: ({ text1, text2 }) => <ErrorToast text1={text1} text2={text2} />,
    undo: ({ text1, props }) => <UndoToast text1={text1} onUndo={props.onUndo} />,
}

const styles = StyleSheet.create({
    undo: {
        minHeight: 36,
        justifyContent: "center",
        paddingHorizontal: SPACING.l,
        borderRadius: BORDER_RADIUS_FULL,
        marginRight: -SPACING.s,
    },
    undoText: {
        fontFamily: DISPLAY_FONT,
        fontWeight: "700",
        fontSize: 15,
    },
})
