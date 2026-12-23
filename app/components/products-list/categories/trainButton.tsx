import { StyleSheet, View } from "react-native"
import { Sparkles } from "lucide-react-native"
import { PillButton } from "@/components/ui"

import useThemes from "@/hooks/themes/useThemes"
import { BORDER_RADIUS_FULL, DOCK_BOTTOM, DOCK_SIDE, FAB_SIZE } from "@/lib/theme"

type Props = {
    training: boolean
    trainModel: () => void
}

// Floating primary pill; while training it dims and says so instead of spinning.
export default function TrainButton({ training, trainModel }: Props) {
    const { vars } = useThemes()

    return (
        <View style={[styles.container, vars.floatShadow]}>
            <PillButton
                label={training ? "Training..." : "Train model"}
                Icon={Sparkles}
                onPress={trainModel}
                disabled={training}
                style={styles.button}
            />
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        position: "absolute",
        bottom: DOCK_BOTTOM,
        right: DOCK_SIDE,
        zIndex: 10,
        borderRadius: BORDER_RADIUS_FULL,
    },
    button: {
        minHeight: FAB_SIZE,
    },
})
