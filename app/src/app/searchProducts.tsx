import { useMemo } from "react"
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
import { useDrawerSettled } from "@/hooks/useDrawerSettled"
import useThemes from "@/theme/useThemes"

export default function SearchProductsScreen() {
    const { vars } = useThemes()
    const settled = useDrawerSettled()
    const { products, query, categories, ...search } = useProductsSearch()
    const { sheetRef, open } = useBottomSheet()

    useShareWithAssistant(
        "searchSnapshot",
        useMemo(() => ({ query, products }), [query, products])
    )

    return (
        <>
            <View style={[styles.container, { backgroundColor: vars.backgroundColor }]}>
                <SearchResults
                    products={products}
                    loading={search.loadingMore}
                    replacing={search.replacing}
                    error={search.error}
                    ready={settled}
                    refreshing={search.refreshing}
                    getNextPage={search.getNextPage}
                    onRefresh={search.refresh}
                    searching={query.trim().length > 0 || categories.length > 0}
                />

                <KeyboardDock>
                    <SearchBar
                        value={query}
                        onChange={search.setQuery}
                        placeholder="Search products"
                        loading={search.replacing}
                    />
                    <FloatingButton
                        Icon={ListFilter}
                        label="Filter products"
                        count={categories.length}
                        onPress={open}
                    />
                </KeyboardDock>
            </View>

            {settled && (
                <CategoryFilterSheet sheetRef={sheetRef} selected={categories} onChange={search.setCategories} />
            )}
        </>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
})
