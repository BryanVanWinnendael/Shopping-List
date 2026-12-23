import { useRef } from "react"
import { ActivityIndicator, FlatList, StyleSheet, View } from "react-native"
import Product from "@/components/products-search/product"
import ListRefreshControl from "@/components/native/listRefreshControl"
import { ProductRowSkeleton } from "@/components/native/skeleton"
import { EmptyState } from "@/components/ui"
import useThemes from "@/hooks/themes/useThemes"
import useHeaderInset from "@/hooks/useHeaderInset"
import { ProductsSearchResponse } from "@/types/generated/contracts/products-search"
import { SPACING } from "@/lib/theme"

type Props = {
    results: ProductsSearchResponse
    loading: boolean
    refreshing: boolean
    getNextPage: () => void
    onRefresh: () => void
    /** A query or category filter is active: an empty list then means "no matches". */
    searching?: boolean
}

const SKELETON_ROWS = Array.from({ length: 7 }, (_, index) => index)

function SkeletonRows() {
    return (
        <>
            {SKELETON_ROWS.map((index) => (
                <ProductRowSkeleton key={`skeleton-${index}`} index={index} />
            ))}
        </>
    )
}

export function List({ results, loading, refreshing, getNextPage, onRefresh, searching }: Props) {
    const { vars } = useThemes()
    const headerInset = useHeaderInset()
    const isInitialLoading = loading && results.products.length === 0

    // The first fetch starts in an effect; don't flash an empty state before it runs.
    const hasLoaded = useRef(false)
    if (loading) hasLoaded.current = true

    const empty = isInitialLoading ? (
        <SkeletonRows />
    ) : !loading && hasLoaded.current ? (
        searching ? (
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
    ) : undefined

    return (
        <FlatList
            data={results.products}
            keyExtractor={(product, index) => product.name + index}
            renderItem={({ item }) => <Product product={item} />}
            onEndReached={getNextPage}
            onEndReachedThreshold={0.5}
            refreshControl={<ListRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            ListFooterComponent={
                loading && !isInitialLoading ? (
                    <ActivityIndicator color={vars.secondaryTextColor} style={styles.footerLoader} />
                ) : undefined
            }
            ListEmptyComponent={empty}
            ListHeaderComponent={<View style={{ height: headerInset }} />}
            showsVerticalScrollIndicator={false}
            automaticallyAdjustKeyboardInsets
            contentContainerStyle={styles.content}
        />
    )
}

const styles = StyleSheet.create({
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
