import { RefObject, useEffect } from "react"
import { StyleSheet, Text, View } from "react-native"

import { useProductsSearch } from "@/hooks/products-search/useProductsSearch"
import { SearchBar } from "@/components/products-search/searchBar"
import { List } from "@/components/products-search/list"
import Filter from "@/components/products-search/filter"
import FilterButton from "@/components/products-search/filterButton"
import AppBottomSheet, { BottomSheetRef } from "@/components/native/bottom-sheet/appBottomSheet"
import { DisplayText } from "@/components/ui"
import KeyboardDock from "@/components/native/keyboardDock"
import useThemes from "@/hooks/themes/useThemes"
import { SPACING } from "@/lib/theme"
import { useRecipesStore } from "@/stores/useRecipesStore"
import { useAiContextStore } from "@/stores/useAiContextStore"

const SNAP_POINTS = ["40%", "55%"]

export default function SearchProducts() {
    const { vars } = useThemes()
    const { states, actions, refs } = useProductsSearch()
    const loadUserRecipes = useRecipesStore((state) => state.loadUserRecipes)
    const setSearchSnapshot = useAiContextStore((state) => state.setSearchSnapshot)

    useEffect(() => {
        loadUserRecipes()
    }, [loadUserRecipes])

    useEffect(() => {
        setSearchSnapshot({ query: states.query, products: states.results.products })
    }, [states.query, states.results.products, setSearchSnapshot])

    const filterCount = states.selectedCategories.length

    return (
        <>
            <View style={[styles.container, { backgroundColor: vars.backgroundColor }]}>
                <List
                    results={states.results}
                    loading={states.loading}
                    refreshing={states.refreshing}
                    getNextPage={actions.getNextPage}
                    onRefresh={actions.refresh}
                    searching={states.query.trim().length > 0 || filterCount > 0}
                />

                <KeyboardDock>
                    <SearchBar value={states.query} updateQuery={actions.updateQuery} />
                    <FilterButton open={actions.open} count={filterCount} />
                </KeyboardDock>
            </View>

            <AppBottomSheet
                ref={refs.bottomSheetRef as RefObject<BottomSheetRef | null>}
                index={-1}
                snapPoints={SNAP_POINTS}
                enablePanDownToClose
                onClose={actions.close}
                backgroundMode="adaptive"
            >
                <View style={styles.sheetContent}>
                    <View style={styles.sheetHeader}>
                        <DisplayText style={styles.headerTitle}>Filter products</DisplayText>
                        <Text style={[styles.headerCount, { color: vars.secondaryTextColor }]}>
                            {filterCount ? `${filterCount} selected` : "All categories"}
                        </Text>
                    </View>

                    <Filter
                        selected={states.selectedCategories}
                        onApply={actions.applyFilters}
                        onClose={actions.close}
                    />
                </View>
            </AppBottomSheet>
        </>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    sheetContent: {
        flex: 1,
    },
    sheetHeader: {
        paddingHorizontal: SPACING.l + 4,
        paddingTop: SPACING.xl,
        paddingBottom: SPACING.m,
    },
    headerTitle: {
        fontSize: 22,
        letterSpacing: -0.3,
    },
    headerCount: {
        marginTop: 2,
        fontSize: 14,
    },
})
