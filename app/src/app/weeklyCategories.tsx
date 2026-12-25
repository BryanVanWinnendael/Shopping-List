import { StyleSheet, View } from "react-native"
import CategorySheet from "@/features/categories/components/categorySheet"
import WeeklyCategoryList from "@/features/categories/components/weeklyCategoryList"
import { useWeeklyCategories } from "@/features/categories/hooks/useWeeklyCategories"
import { useDrawerSettled } from "@/hooks/useDrawerSettled"
import useThemes from "@/theme/useThemes"

export default function WeeklyCategoriesScreen() {
    const { vars } = useThemes()
    const settled = useDrawerSettled()
    const { states, actions, sheetRef } = useWeeklyCategories()

    return (
        <View style={[styles.container, { backgroundColor: vars.backgroundColor }]}>
            <WeeklyCategoryList
                open={actions.open}
                weeklyProducts={states.weeklyProducts}
                error={states.error}
                ready={settled}
                refreshing={states.loading && states.weeklyProducts !== null}
                refresh={actions.getWeeklyProducts}
            />

            {settled && <CategorySheet sheetRef={sheetRef} updateCategory={actions.updateCategory} />}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: 16,
    },
})
