import { ActivityIndicator, FlatList, StyleSheet, View } from "react-native"
import SearchResult from "@/features/product-search/components/searchResult"
import ListRefreshControl from "@/components/listRefreshControl"
import LoadError from "@/components/loadError"
import SearchResultsSkeleton from "@/features/product-search/components/searchResultsSkeleton"
import { EmptyState } from "@/components/ui"
import useThemes from "@/theme/useThemes"
import useHeaderInset from "@/hooks/useHeaderInset"
import { AppErrorCode } from "@/lib/errors"
import { ProductsSearchResponse } from "@/types/generated/contracts/products-search"
import { SPACING } from "@/theme/tokens"

type Props = {
    results: ProductsSearchResponse
    loading: boolean
    /** Other results are on their way: the placeholder shows until they are there. */
    replacing: boolean
    /** Why there is nothing to show. */
    error: AppErrorCode | null
    /** False while the screen slides in: only the placeholder shows then, to keep that smooth. */
    ready: boolean
    refreshing: boolean
    getNextPage: () => void
    onRefresh: () => void
    /** A query or category filter is active: an empty list then means "no matches". */
    searching?: boolean
}

const NO_PRODUCTS: ProductsSearchResponse["products"] = []

export default function SearchResults({
    results,
    loading,
    replacing,
    error,
    ready,
    refreshing,
    getNextPage,
    onRefresh,
    searching,
}: Props) {
    const { vars } = useThemes()
    const headerInset = useHeaderInset()
    const showPlaceholder = !ready || replacing

    const empty = showPlaceholder ? undefined : error ? (
        <LoadError
            title="Couldn't load the products"
            error={error}
            onRetry={onRefresh}
            tint="lilac"
            style={styles.empty}
        />
    ) : searching ? (
        <EmptyState
            mood="sleepy"
            title="No products found"
            body="Try another name or clear the filters."
            tint="lilac"
            style={styles.empty}
        />
    ) : (
        <EmptyState
            mood="wave"
            title="Search for products"
            body="Type a product name to see what the stores have."
            tint="lilac"
            style={styles.empty}
        />
    )

    return (
        <View style={styles.container}>
            <FlatList
                data={showPlaceholder ? NO_PRODUCTS : results.products}
                keyExtractor={(product, index) => product.name + index}
                renderItem={({ item }) => <SearchResult product={item} />}
                onEndReached={showPlaceholder ? undefined : getNextPage}
                onEndReachedThreshold={0.5}
                refreshControl={<ListRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                ListFooterComponent={
                    !showPlaceholder && loading && results.products.length > 0 ? (
                        <ActivityIndicator color={vars.secondaryTextColor} style={styles.footerLoader} />
                    ) : undefined
                }
                ListEmptyComponent={empty}
                ListHeaderComponent={<View style={{ height: headerInset }} />}
                showsVerticalScrollIndicator={false}
                automaticallyAdjustKeyboardInsets
                contentContainerStyle={styles.content}
            />

            {showPlaceholder && <SearchResultsSkeleton top={headerInset} />}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        paddingHorizontal: SPACING.l,
        paddingBottom: 90,
    },
    empty: {
        marginTop: SPACING.xl,
    },
    footerLoader: {
        marginTop: SPACING.s,
    },
})
