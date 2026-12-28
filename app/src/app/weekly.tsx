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
    const weekly = useWeeklyProducts()

    return (
        <View style={[styles.container, { backgroundColor: vars.backgroundColor }]}>
            <WeeklyList
                products={weekly.products}
                remove={weekly.remove}
                loading={weekly.loading}
                error={weekly.error}
                refreshing={weekly.refreshing}
                refresh={weekly.refresh}
                ready={settled}
            />

            <KeyboardDock style={styles.inputOverlay}>
                <WeeklyInput
                    createWeeklyProduct={weekly.add}
                    setProduct={weekly.setProduct}
                    product={weekly.product}
                    loading={weekly.adding}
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
