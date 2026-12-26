import { useCallback, useEffect, useRef, useState } from "react"
import { ActivityIndicator, FlatList, StyleSheet, View } from "react-native"
import Animated, {
    Easing,
    useAnimatedStyle,
    useReducedMotion,
    useSharedValue,
    withDelay,
    withSequence,
    withTiming,
} from "react-native-reanimated"
import { useRecipesFilter } from "@/features/recipes/hooks/useRecipesFilter"
import { useRecipesStore } from "@/features/recipes/useRecipesStore"
import useThemes from "@/theme/useThemes"
import useHeaderInset from "@/hooks/useHeaderInset"
import RecipeSectionHeader from "@/features/recipes/components/recipeSectionHeader"
import RecipeCard from "@/features/recipes/components/recipeCard"
import ListRefreshControl from "@/components/listRefreshControl"
import LoadError from "@/components/loadError"
import RecipeListSkeleton from "@/features/recipes/components/recipeListSkeleton"
import { EmptyState } from "@/components/ui"
import { AppErrorCode } from "@/lib/errors"
import { RecipeListRow } from "@/features/recipes/hooks/useRecipeList"
import { BAR_HEIGHT, BORDER_RADIUS_L, DOCK_BOTTOM, SPACING } from "@/theme/tokens"

// Long enough for the create sheet to finish sliding down before the list moves.
const SHEET_CLOSE_DELAY = 350
// The ring waits for the scroll to arrive, then holds a moment before fading.
const RING_DELAY = 450
const RING_HOLD = 900
// About what fits on a screen; the rest follows in small batches.
const INITIAL_ROWS = 5
const NO_ROWS: RecipeListRow[] = []
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1)

const keyExtractor = (item: RecipeListRow, index: number) =>
    item.type === "section" ? `section-${item.title}-${index}` : `recipe-${item.recipe.id}`

type Props = {
    sections: RecipeListRow[]
    getNextPage: () => void
    refreshing: boolean
    refresh: () => void
    loading: boolean
    /** Other results are on their way: the placeholder shows until they are there. */
    replacing: boolean
    /** Why there is nothing to show. */
    error: AppErrorCode | null
    /** False while the screen slides in: only the placeholder shows then, to keep that smooth. */
    ready: boolean
    /** The active search; picks the "no results" empty state over the "no recipes yet" one. */
    query?: string
}

export default function RecipeList({
    sections,
    getNextPage,
    refreshing,
    refresh,
    loading,
    replacing,
    error,
    ready,
    query = "",
}: Props) {
    // The first section title brings its own top margin.
    const headerInset = useHeaderInset(sections.length > 0 ? SPACING.xs : SPACING.m)
    const flatListRef = useRef<FlatList>(null)
    const lastCreatedId = useRecipesStore((state) => state.lastCreatedId)
    const clearLastCreated = useRecipesStore((state) => state.clearLastCreated)
    const [highlightId, setHighlightId] = useState<string | null>(null)

    const { count: filterCount, clear: clearFilter } = useRecipesFilter()

    const showPlaceholder = !ready || replacing
    const rows = showPlaceholder ? NO_ROWS : sections
    // For the timers below: the list can change while they wait.
    const rowsRef = useRef(rows)
    rowsRef.current = rows

    // After creating a recipe, bring it into view: wait for the create sheet to
    // slide away, scroll smoothly to the new card, then ring it for a moment so
    // the eye lands on it. Recipes hidden by the active search or filters are skipped.
    const scrollTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

    useEffect(() => {
        if (!lastCreatedId) return

        const findRow = (list: RecipeListRow[]) =>
            list.findIndex((item) => item.type === "recipe" && item.recipe.id === lastCreatedId)
        const isListed = findRow(sections) >= 0
        // Consume it right away so it only ever fires once. The timer lives in a
        // ref, so the re-run this causes doesn't cancel the pending scroll.
        clearLastCreated()
        if (!isListed) return

        const id = lastCreatedId
        if (scrollTimer.current) clearTimeout(scrollTimer.current)
        scrollTimer.current = setTimeout(() => {
            const index = findRow(rowsRef.current)
            // The list throws for a row that it doesn't have.
            if (index < 0) return
            flatListRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0.3 })
            setHighlightId(id)
        }, SHEET_CLOSE_DELAY)
    }, [lastCreatedId, sections, clearLastCreated])

    useEffect(
        () => () => {
            if (scrollTimer.current) clearTimeout(scrollTimer.current)
        },
        []
    )

    const clearHighlight = useCallback(() => setHighlightId(null), [])

    // Rows below the rendered window have no layout yet: jump close using the
    // average row height, then finish with an animated scroll once it's rendered.
    const handleScrollToIndexFailed = useCallback((info: { index: number; averageItemLength: number }) => {
        flatListRef.current?.scrollToOffset({
            offset: info.averageItemLength * info.index,
            animated: true,
        })
        scrollTimer.current = setTimeout(() => {
            if (info.index >= rowsRef.current.length) return
            flatListRef.current?.scrollToIndex({ index: info.index, animated: true, viewPosition: 0.3 })
        }, 300)
    }, [])

    const renderRecipe = useCallback(
        ({ item }: { item: RecipeListRow }) => {
            if (item.type === "section") {
                return <RecipeSectionHeader title={item.title} />
            }

            const card = <RecipeCard recipe={item.recipe} />

            return item.recipe.id === highlightId ? (
                <View>
                    {card}
                    <NewRecipeRing onDone={clearHighlight} />
                </View>
            ) : (
                card
            )
        },
        [highlightId, clearHighlight]
    )

    const emptyComponent = showPlaceholder ? undefined : error ? (
        <LoadError title="Couldn't load the recipes" error={error} onRetry={refresh} />
    ) : query.trim() ? (
        <EmptyState mood="sleepy" title="No recipes found" body="Try another word, or loosen the filters." />
    ) : filterCount > 0 ? (
        <EmptyState
            mood="sleepy"
            title="No recipes match"
            body="Take off a filter to see more."
            action="Clear filters"
            onAction={clearFilter}
        />
    ) : (
        <EmptyState mood="wave" title="No recipes yet" body="Tap the plus button to add your first recipe." />
    )

    return (
        <View style={styles.container}>
            <FlatList
                ref={flatListRef}
                data={rows}
                keyExtractor={keyExtractor}
                initialNumToRender={INITIAL_ROWS}
                maxToRenderPerBatch={INITIAL_ROWS}
                ListHeaderComponent={<View style={{ height: headerInset }} />}
                onScrollToIndexFailed={handleScrollToIndexFailed}
                extraData={highlightId}
                onEndReached={showPlaceholder ? undefined : getNextPage}
                onEndReachedThreshold={0.5}
                refreshControl={<ListRefreshControl refreshing={refreshing} onRefresh={refresh} />}
                renderItem={renderRecipe}
                showsVerticalScrollIndicator={false}
                automaticallyAdjustKeyboardInsets
                contentContainerStyle={styles.content}
                ListEmptyComponent={emptyComponent}
                ListFooterComponent={
                    !showPlaceholder && loading && sections.length > 0 ? (
                        <ActivityIndicator style={styles.footerLoader} />
                    ) : undefined
                }
            />

            {showPlaceholder && <RecipeListSkeleton />}
        </View>
    )
}

/**
 * A green ring that fades in around the new recipe once the scroll has
 * arrived, holds briefly, and fades out. Opacity only; Reduce Motion keeps
 * it as a plain show-and-hide.
 */
function NewRecipeRing({ onDone }: { onDone: () => void }) {
    const { vars } = useThemes()
    const reduceMotion = useReducedMotion()
    const opacity = useSharedValue(0)

    useEffect(() => {
        const fade = (to: number, duration: number) =>
            withTiming(to, { duration: reduceMotion ? 0 : duration, easing: EASE_OUT })

        opacity.set(withSequence(withDelay(RING_DELAY, fade(1, 260)), withDelay(RING_HOLD, fade(0, 600))))

        const timer = setTimeout(onDone, RING_DELAY + 260 + RING_HOLD + 600)
        return () => clearTimeout(timer)
    }, [opacity, reduceMotion, onDone])

    const ringStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }))

    return (
        <Animated.View
            pointerEvents="none"
            style={[styles.ring, { borderColor: vars.accentColor, backgroundColor: vars.accentSoftColor }, ringStyle]}
        />
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        // Clear the floating dock (search bar + FABs) at the bottom.
        paddingBottom: DOCK_BOTTOM + BAR_HEIGHT + SPACING.xl,
    },
    footerLoader: {
        marginTop: 10,
    },
    ring: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        // The card's link carries a bottom margin; stop the ring at the card's edge.
        bottom: SPACING.l,
        borderRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
        borderWidth: 2.5,
    },
})
