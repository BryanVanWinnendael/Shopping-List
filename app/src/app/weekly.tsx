import { StyleSheet, View } from "react-native"
import WeeklyInput from "@/features/weekly/components/weeklyInput"
import WeeklyList from "@/features/weekly/components/weeklyList"
import { useWeeklyProducts } from "@/features/weekly/useWeeklyProducts"
import KeyboardDock from "@/components/keyboardDock"
import { useDrawerSettled } from "@/hooks/useDrawerSettled"
import useThemes from "@/theme/useThemes"

export default function Weekly() {
    const { vars } = useThemes()
    const settled = useDrawerSettled()
    const { states, actions } = useWeeklyProducts()

    return (
        <View style={[styles.container, { backgroundColor: vars.backgroundColor }]}>
            <WeeklyList
                getWeeklyProducts={actions.getWeeklyProducts}
                deleteWeeklyProduct={actions.deleteWeeklyProduct}
                weeklyProducts={states.weeklyProducts}
                loading={states.loading}
                error={states.error}
                ready={settled}
            />

            <KeyboardDock style={styles.inputOverlay}>
                <WeeklyInput
                    createWeeklyProduct={actions.createWeeklyProduct}
                    setProduct={actions.setProduct}
                    product={states.product}
                    loading={states.loading}
                />
            </KeyboardDock>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    inputOverlay: {
        ...StyleSheet.absoluteFill,
        justifyContent: "flex-end",
    },
})
