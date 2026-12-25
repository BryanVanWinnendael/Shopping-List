import { StyleSheet, View } from "react-native"
import CategorySheet from "@/features/categories/components/categorySheet"
import ProductCategoryList from "@/features/categories/components/productCategoryList"
import TrainButton from "@/features/categories/components/trainButton"
import { useProductCategories } from "@/features/categories/hooks/useProductCategories"
import { useProductsListStore } from "@/features/shopping-list/useProductsListStore"
import { useDrawerSettled } from "@/hooks/useDrawerSettled"
import useThemes from "@/theme/useThemes"

export default function CategoriesScreen() {
    const { vars } = useThemes()
    const settled = useDrawerSettled()
    const products = useProductsListStore((state) => state.products)
    const { states, actions, sheetRef } = useProductCategories()

    return (
        <>
            <View style={[styles.container, { backgroundColor: vars.backgroundColor }]}>
                <TrainButton trainModel={actions.trainModel} training={states.training} />
                <ProductCategoryList open={actions.open} products={products} ready={settled} />
            </View>

            {settled && <CategorySheet sheetRef={sheetRef} updateCategory={actions.updateCategory} />}
        </>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: 16,
    },
})
