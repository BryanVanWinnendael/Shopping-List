import { StyleSheet, View } from "react-native"
import CategorySheet from "@/features/categories/components/categorySheet"
import WeeklyCategoryList from "@/features/categories/components/weeklyCategoryList"
import { useWeeklyCategories } from "@/features/categories/hooks/useWeeklyCategories"
import { useDrawerSettled } from "@/hooks/useDrawerSettled"
import useThemes from "@/theme/useThemes"

export default function WeeklyCategoriesScreen() {
    const { vars } = useThemes()
    const settled = useDrawerSettled()
    const { products, error, refreshing, refresh, open, updateCategory, sheetRef } = useWeeklyCategories()

    return (
        <View style={[styles.container, { backgroundColor: vars.backgroundColor }]}>
            <WeeklyCategoryList
                open={open}
                weeklyProducts={products}
                error={error}
                ready={settled}
                refreshing={refreshing}
                refresh={refresh}
            />

            {settled && <CategorySheet sheetRef={sheetRef} updateCategory={updateCategory} />}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: 16,
    },
})
