import { ActivityIndicator, StyleSheet, View } from "react-native"
import { PressableScale } from "pressto"
import LiquidGlassView from "@/components/native/liquidGlassView"
import { Trash2 } from "lucide-react-native"

import useThemes from "@/hooks/themes/useThemes"
import { BORDER_RADIUS_FULL, DOCK_BOTTOM, DOCK_SIDE, FAB_ICON_SIZE, FAB_SIZE } from "@/lib/theme"

type Props = {
    clearLogs: () => void
    loading: boolean
}

// Round floating FAB on a solid surface; the bin is the one red thing on the screen.
export default function ClearButton({ clearLogs, loading }: Props) {
    const { vars } = useThemes()

    return (
        <View style={styles.container}>
            <LiquidGlassView style={styles.fab}>
                <PressableScale
                    enabled={!loading}
                    onPress={clearLogs}
                    accessibilityRole="button"
                    accessibilityLabel="Clear logs"
                    accessibilityState={{ busy: loading, disabled: loading }}
                    style={styles.button}
                >
                    {loading ? (
                        <ActivityIndicator color={vars.dangerColor} />
                    ) : (
                        <Trash2 size={FAB_ICON_SIZE} color={vars.dangerColor} strokeWidth={2.3} />
                    )}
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
        zIndex: 1,
    },
    fab: {
        width: FAB_SIZE,
        height: FAB_SIZE,
        borderRadius: BORDER_RADIUS_FULL,
    },
    button: {
        width: FAB_SIZE,
        height: FAB_SIZE,
        borderRadius: BORDER_RADIUS_FULL,
        alignItems: "center",
        justifyContent: "center",
    },
})
