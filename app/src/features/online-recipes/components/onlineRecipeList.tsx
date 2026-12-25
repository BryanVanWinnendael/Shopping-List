import { useCallback } from "react"
import { ActivityIndicator, FlatList, StyleSheet, View } from "react-native"
import Animated, { FadeIn } from "react-native-reanimated"
import OnlineRecipeCard from "@/features/online-recipes/components/onlineRecipeCard"
import ListRefreshControl from "@/components/listRefreshControl"
import LoadError from "@/components/loadError"
import OnlineRecipeListSkeleton from "@/features/online-recipes/components/onlineRecipeListSkeleton"
import { EmptyState } from "@/components/ui"
import useThemes from "@/theme/useThemes"
import useHeaderInset from "@/hooks/useHeaderInset"
import { HEADER_HEIGHT, MOTION, SPACING } from "@/theme/tokens"
import { AppErrorCode } from "@/lib/errors"
import { OnlineRecipe } from "@/types/generated/models/online_recipe"

type Props = {
    results: OnlineRecipe[]
    onEndReached: () => void
    onRefresh: () => void
    loading: boolean
    /** Other results are on their way: the placeholder shows until they are there. */
    replacing: boolean
    /** Why there is nothing to show. */
    error: AppErrorCode | null
    /** False while the screen slides in: only the placeholder shows then, to keep that smooth. */
    ready: boolean
    refreshing: boolean
    variant?: "list" | "grid"
    /** Only given while filters are on. */
    onClearFilters?: () => void
}

// About what fits on a screen; the rest follows in small batches.
const INITIAL_ROWS = 5
const STYLE_FADE_IN = FadeIn.duration(MOTION.state)
const NO_RECIPES: OnlineRecipe[] = []

// Keyed by url so pinning a recipe (which reorders the list) reuses the same rows.
const keyExtractor = (item: OnlineRecipe) => item.url

export function List({
    results,
    onEndReached,
    onRefresh,
    loading,
    replacing,
    error,
    ready,
    refreshing,
    variant = "list",
    onClearFilters,
}: Props) {
    const { vars } = useThemes()
    const headerInset = useHeaderInset()
    const isGrid = variant === "grid"
    const showPlaceholder = !ready || replacing

    const renderItem = useCallback(
        ({ item }: { item: OnlineRecipe }) => (
            <View style={styles.cell}>
                <OnlineRecipeCard recipe={item} variant={variant} />
            </View>
        ),
        [variant]
    )

    const empty = showPlaceholder ? undefined : error ? (
        <LoadError
            title="Couldn't load the recipes"
            error={error}
            onRetry={onRefresh}
            tint="sky"
            style={styles.empty}
        />
    ) : (
        <EmptyState
            mood="sleepy"
            title="No recipes found"
            body={onClearFilters ? "Take off a filter to see more." : "Try another word."}
            action="Clear filters"
            onAction={onClearFilters}
            tint="sky"
            style={styles.empty}
        />
    )

    return (
        <View style={styles.container}>
            {/* Keyed, because a FlatList can't change its columns: the other style fades in. */}
            <Animated.View key={variant} entering={STYLE_FADE_IN} style={styles.container}>
                <FlatList
                    data={showPlaceholder ? NO_RECIPES : results}
                    keyExtractor={keyExtractor}
                    initialNumToRender={INITIAL_ROWS}
                    maxToRenderPerBatch={INITIAL_ROWS}
                    renderItem={renderItem}
                    numColumns={isGrid ? 2 : 1}
                    columnWrapperStyle={isGrid ? styles.gridRow : undefined}
                    showsVerticalScrollIndicator={false}
                    automaticallyAdjustKeyboardInsets
                    contentContainerStyle={[styles.content, { paddingTop: headerInset }]}
                    onEndReached={showPlaceholder ? undefined : onEndReached}
                    onEndReachedThreshold={0.5}
                    refreshControl={<ListRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                    ListEmptyComponent={empty}
                    ListFooterComponent={
                        !showPlaceholder && loading && results.length > 0 ? (
                            <ActivityIndicator color={vars.secondaryTextColor} style={styles.loader} />
                        ) : undefined
                    }
                />
            </Animated.View>

            {showPlaceholder && <OnlineRecipeListSkeleton top={headerInset} />}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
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
