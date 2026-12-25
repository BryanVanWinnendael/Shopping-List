import { useEffect, useMemo } from "react"
import { StyleSheet, View } from "react-native"
import { ListFilter } from "lucide-react-native"
import { useBottomSheet } from "@/components/bottom-sheet/useBottomSheet"
import FloatingButton from "@/components/floatingButton"
import KeyboardDock from "@/components/keyboardDock"
import SearchBar from "@/components/searchBar"
import { useShareWithAssistant } from "@/features/assistant/useAiContextStore"
import CategoryFilterSheet from "@/features/product-search/components/categoryFilterSheet"
import SearchResults from "@/features/product-search/components/searchResults"
import { useProductsSearch } from "@/features/product-search/useProductsSearch"
import { useRecipesStore } from "@/features/recipes/useRecipesStore"
import { useDrawerSettled } from "@/hooks/useDrawerSettled"
import useThemes from "@/theme/useThemes"

export default function SearchProductsScreen() {
    const { vars } = useThemes()
    const settled = useDrawerSettled()
    const { states, actions } = useProductsSearch()
    const { sheetRef, open } = useBottomSheet()
    const loadUserRecipes = useRecipesStore((state) => state.loadUserRecipes)

    // A found product can be added to one of them.
    useEffect(() => {
        void loadUserRecipes()
    }, [loadUserRecipes])

    const { query } = states
    const { products } = states.results
    useShareWithAssistant(
        "searchSnapshot",
        useMemo(() => ({ query, products }), [query, products])
    )

    const filterCount = states.selectedCategories.length

    return (
        <>
            <View style={[styles.container, { backgroundColor: vars.backgroundColor }]}>
                <SearchResults
                    results={states.results}
                    loading={states.loading}
                    replacing={states.replacing}
                    error={states.error}
                    ready={settled}
                    refreshing={states.refreshing}
                    getNextPage={actions.getNextPage}
                    onRefresh={actions.refresh}
                    searching={states.query.trim().length > 0 || filterCount > 0}
                />

                <KeyboardDock>
                    <SearchBar
                        value={states.query}
                        onChange={actions.updateQuery}
                        placeholder="Search products"
                        loading={states.replacing}
                    />
                    <FloatingButton Icon={ListFilter} label="Filter products" count={filterCount} onPress={open} />
                </KeyboardDock>
            </View>

            {settled && (
                <CategoryFilterSheet
                    sheetRef={sheetRef}
                    selected={states.selectedCategories}
                    onChange={actions.applyFilters}
                />
            )}
        </>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
})
