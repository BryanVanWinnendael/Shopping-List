import { PressableScale } from "pressto"
import { Plus } from "lucide-react-native"
import LiquidGlassView from "@/components/native/liquidGlassView"
import { StyleSheet, View } from "react-native"
import useThemes from "@/hooks/themes/useThemes"
import { BORDER_RADIUS_FULL, DOCK_BOTTOM, DOCK_SIDE, FAB_ICON_SIZE, FAB_SIZE } from "@/lib/theme"

type Props = {
    onPress: () => void
}

/** Primary dock FAB: filled with the garden green. */
export default function BottomSheetButton({ onPress }: Props) {
    const { vars } = useThemes()

    return (
        <View style={styles.container}>
            <LiquidGlassView style={styles.surface} tintColor={vars.accentColor} isInteractive>
                <PressableScale
                    onPress={onPress}
                    accessibilityRole="button"
                    accessibilityLabel="Create a recipe"
                    style={styles.button}
                >
                    <Plus size={FAB_ICON_SIZE + 2} strokeWidth={2.6} color={vars.onAccentColor} />
                </PressableScale>
            </LiquidGlassView>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        position: "absolute",
        bottom: DOCK_BOTTOM,
        right: DOCK_SIDE,
        height: FAB_SIZE,
        width: FAB_SIZE,
        zIndex: 1,
    },
    surface: {
        height: FAB_SIZE,
        width: FAB_SIZE,
        borderRadius: BORDER_RADIUS_FULL,
    },
    button: {
        width: FAB_SIZE,
        height: FAB_SIZE,
        justifyContent: "center",
        alignItems: "center",
    },
})
