import { useCallback, useRef } from "react"
import { ActivityIndicator, FlatList, StyleSheet, View } from "react-native"
import Recipe from "@/components/online-recipes/recipe"
import ListRefreshControl from "@/components/native/listRefreshControl"
import { RecipeCardSkeleton } from "@/components/native/skeleton"
import { EmptyState } from "@/components/ui"
import useThemes from "@/hooks/themes/useThemes"
import useHeaderInset from "@/hooks/useHeaderInset"
import { HEADER_HEIGHT } from "@/lib/constants"
import { SPACING } from "@/lib/theme"
import { OnlineRecipe } from "@/types/generated/models/online_recipe"

type Props = {
    results: OnlineRecipe[]
    onEndReached: () => void
    onRefresh: () => void
    loading: boolean
    refreshing: boolean
    variant?: "list" | "grid"
    /** True while a search query is active: an empty list then means "no matches", not "failed to load". */
    searching?: boolean
    /** The website answered that nothing fits, so an empty list isn't an error. */
    noMatches?: boolean
    /** Only given while filters are on. */
    onClearFilters?: () => void
}

// Keyed by url so pinning a recipe (which reorders the list) reuses the same rows.
const keyExtractor = (item: OnlineRecipe) => item.url

export function List({
    results,
    onEndReached,
    onRefresh,
    loading,
    refreshing,
    variant = "list",
    searching,
    noMatches,
    onClearFilters,
}: Props) {
    const { vars } = useThemes()
    const headerInset = useHeaderInset()
    const isGrid = variant === "grid"
    const isInitialLoading = loading && results.length === 0

    // The first fetch starts in an effect, so the very first render is "not loading,
    // no results". Only show the empty state once a request has actually run.
    const hasLoaded = useRef(false)
    if (loading) hasLoaded.current = true

    const renderItem = useCallback(
        ({ item }: { item: OnlineRecipe }) => (
            <View style={styles.cell}>
                <Recipe recipe={item} variant={variant} />
            </View>
        ),
        [variant]
    )

    const empty = isInitialLoading ? (
        <InitialSkeleton />
    ) : !loading && hasLoaded.current ? (
        searching || noMatches ? (
            <EmptyState
                mood="sleepy"
                title="No recipes found"
                body={onClearFilters ? "Take off a filter to see more." : "Try another word."}
                action="Clear filters"
                onAction={onClearFilters}
                tint="sky"
                style={styles.empty}
            />
        ) : (
            <EmptyState
                mood="sad"
                title="Couldn't load recipes"
                body="Pull down to try again."
                tint="sky"
                style={styles.empty}
            />
        )
    ) : undefined

    return (
        <FlatList
            key={variant}
            data={results}
            keyExtractor={keyExtractor}
            renderItem={renderItem}
            numColumns={isGrid ? 2 : 1}
            columnWrapperStyle={isGrid ? styles.gridRow : undefined}
            showsVerticalScrollIndicator={false}
            automaticallyAdjustKeyboardInsets
            contentContainerStyle={[styles.content, { paddingTop: headerInset }]}
            onEndReached={onEndReached}
            onEndReachedThreshold={0.5}
            refreshControl={<ListRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            ListEmptyComponent={empty}
            ListFooterComponent={
                loading && !isInitialLoading ? (
                    <ActivityIndicator color={vars.secondaryTextColor} style={styles.loader} />
                ) : undefined
            }
        />
    )
}

function InitialSkeleton() {
    return (
        <View>
            {[0, 1, 2, 3].map((index) => (
                <RecipeCardSkeleton key={index} index={index} />
            ))}
        </View>
    )
}

const styles = StyleSheet.create({
    content: {
        paddingBottom: HEADER_HEIGHT + 85,
        paddingHorizontal: SPACING.l,
    },
    gridRow: {
        gap: SPACING.m,
    },
    cell: {
        flex: 1,
    },
    empty: {
        marginTop: SPACING.xl,
    },
    loader: {
        marginTop: SPACING.s,
    },
})
