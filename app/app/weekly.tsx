import { StyleSheet, View } from "react-native"
import Input from "@/components/weekly/input"
import List from "@/components/weekly/list"
import { useWeeklyProducts } from "@/hooks/weekly/useWeeklyProducts"
import KeyboardDock from "@/components/native/keyboardDock"
import useThemes from "@/hooks/themes/useThemes"

export default function Weekly() {
    const { vars } = useThemes()
    const { states, actions } = useWeeklyProducts()

    return (
        <View style={[styles.container, { backgroundColor: vars.backgroundColor }]}>
            <List
                getCronProducts={actions.getCronProducts}
                deleteCronProduct={actions.deleteCronProduct}
                cronProducts={states.cronProducts}
                loading={states.loading}
            />

            <KeyboardDock style={styles.inputOverlay}>
                <Input
                    createCronProduct={actions.createCronProduct}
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
