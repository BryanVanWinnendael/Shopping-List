import { useCallback, useMemo, useRef } from "react"
import {
    FlatList,
    ListRenderItemInfo,
    NativeScrollEvent,
    NativeSyntheticEvent,
    StyleSheet,
    Text,
    View,
} from "react-native"
import Animated, { useAnimatedScrollHandler, useAnimatedStyle } from "react-native-reanimated"
import { Product } from "@/features/shopping-list/types"
import { useProductsListStore } from "@/features/shopping-list/useProductsListStore"
import ProductRow from "@/features/shopping-list/components/productRow"
import { ProductRowSkeleton } from "@/components/skeleton"
import useThemes from "@/theme/useThemes"
import useHeaderInset from "@/hooks/useHeaderInset"
import useKeyboardOffset from "@/hooks/useKeyboardOffset"
import { useAddSuggestion, useSuggestions } from "@/features/suggestions/useSuggestions"
import SuggestionPill from "@/features/suggestions/components/suggestionPill"
import { SUGGESTIONS_BAR_HEIGHT } from "@/features/suggestions/components/suggestionsBar"
import { EmptyState } from "@/components/ui"
import { BORDER_RADIUS_FULL, DISPLAY_FONT, SPACING, HEADER_HEIGHT } from "@/theme/tokens"
import { TintKey } from "@/theme/palettes"

const SKELETON_ROWS = Array.from({ length: 7 }, (_, index) => index)

// A recipe block keeps its position based on when its oldest product was added,
// so deleting any other product in the group leaves the block where it is.
const addedAt = (items: Product[]) => Math.min(...items.map((item) => item.date))

const keyExtractor = (item: Row) => item.key

type Props = {
    /** Has to keep its identity, or every row renders again. */
    onEdit: (product: Product) => void
    // A Reanimated scroll handler (UI thread) or a plain JS one.
    onScroll: ((event: NativeSyntheticEvent<NativeScrollEvent>) => void) | ReturnType<typeof useAnimatedScrollHandler>
}

type Row =
    | { kind: "header"; key: string; title: string; count: number; tint: TintKey }
    | { kind: "product"; key: string; product: Product }

function SectionHeader({ title, count, tint }: { title: string; count: number; tint: TintKey }) {
    const { vars } = useThemes()

    return (
        <View style={styles.sectionHeader}>
            <Text accessibilityRole="header" style={[styles.sectionTitle, { color: vars.textColor }]} numberOfLines={1}>
                {title}
            </Text>
            <View style={[styles.countPill, { backgroundColor: vars.tints[tint] }]}>
                <Text style={[styles.countText, { color: vars.tertiaryTextColor }]}>{count}</Text>
            </View>
        </View>
    )
}

// Shown between the header and the composer once the list has loaded empty.
function ListEmpty() {
    const keyboardOffset = useKeyboardOffset()
    const suggestions = useSuggestions()
    const addSuggestion = useAddSuggestion()

    // Stays centred in the space the keyboard leaves.
    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: -keyboardOffset.get() / 2 }],
    }))

    return (
        <Animated.View style={[styles.empty, animatedStyle]}>
            <EmptyState
                mood="happy"
                title="All done!"
                body={
                    suggestions.length
                        ? "Nothing left to buy. Time for one of these?"
                        : "Nothing left to buy. Add something below."
                }
            >
                {suggestions.length ? (
                    <View style={styles.suggestions}>
                        {suggestions.map((suggestion) => (
                            <SuggestionPill key={suggestion.product} suggestion={suggestion} onPress={addSuggestion} />
                        ))}
                    </View>
                ) : null}
            </EmptyState>
        </Animated.View>
    )
}

export default function ProductList({ onEdit, onScroll }: Props) {
    const products = useProductsListStore((state) => state.products)
    const scrollRef = useRef<FlatList>(null)
    const hasSuggestions = useSuggestions().length > 0
    const topSpacing = { paddingTop: useHeaderInset(SPACING.s) }

    const renderItem = useCallback(
        ({ item }: ListRenderItemInfo<Row>) =>
            item.kind === "header" ? (
                <SectionHeader title={item.title} count={item.count} tint={item.tint} />
            ) : (
                <ProductRow product={item.product} scrollRef={scrollRef} onEdit={onEdit} />
            ),
        [onEdit]
    )

    const rows = useMemo<Row[] | null>(() => {
        if (!products) return null

        const groups = new Map<string, Product[]>()
        const ungrouped: Product[] = []

        for (const product of Object.values(products)) {
            const recipeId = product.recipe?.id

            if (!recipeId) {
                ungrouped.push(product)
                continue
            }

            if (!groups.has(recipeId)) {
                groups.set(recipeId, [])
            }

            groups.get(recipeId)!.push(product)
        }

        const toProductRow = (product: Product): Row => ({ kind: "product", key: product.id, product })

        // No recipe items: plain product rows, no headers.
        if (groups.size === 0) return ungrouped.map(toProductRow)

        // Order the blocks by when each recipe was added, not by whichever of its
        // products happens to sort first: that position comes from the product
        // list's category sort, so deleting the anchoring product used to make the
        // whole block jump elsewhere.
        const orderedRecipes = [...groups.entries()].sort(([, a], [, b]) => addedAt(a) - addedAt(b))

        const result: Row[] = []

        if (ungrouped.length > 0) {
            result.push({
                kind: "header",
                key: "header-ungrouped",
                title: "Shopping list",
                count: ungrouped.length,
                tint: "mint",
            })
            result.push(...ungrouped.map(toProductRow))
        }

        for (const [recipeId, items] of orderedRecipes) {
            result.push({
                kind: "header",
                key: `header-${recipeId}`,
                title: items[0].recipe!.title,
                count: items.length,
                tint: "peach",
            })
            result.push(...items.map(toProductRow))
        }

        return result
    }, [products])

    if (products === null || rows === null) {
        return (
            <FlatList
                data={SKELETON_ROWS}
                keyExtractor={(item) => `skeleton-${item}`}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[styles.contentContainer, topSpacing, styles.skeletonContainer]}
                renderItem={({ index }) => <ProductRowSkeleton index={index} />}
            />
        )
    }

    return (
        <Animated.FlatList
            onScroll={onScroll}
            scrollEventThrottle={16}
            ref={scrollRef}
            data={rows}
            keyExtractor={keyExtractor}
            showsVerticalScrollIndicator={false}
            automaticallyAdjustKeyboardInsets
            // Tapping a suggestion works at once, also while the keyboard is open.
            keyboardShouldPersistTaps={rows.length === 0 ? "handled" : "never"}
            contentContainerStyle={[
                styles.contentContainer,
                topSpacing,
                rows.length === 0 ? styles.emptyContainer : hasSuggestions && styles.withSuggestions,
            ]}
            renderItem={renderItem}
            ListEmptyComponent={ListEmpty}
        />
    )
}

const styles = StyleSheet.create({
    contentContainer: {
        paddingBottom: HEADER_HEIGHT + 85,
    },
    // The pills float above the input.
    withSuggestions: {
        paddingBottom: HEADER_HEIGHT + 85 + SUGGESTIONS_BAR_HEIGHT,
    },
    suggestions: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: SPACING.s,
        marginTop: SPACING.l,
    },
    skeletonContainer: {
        paddingHorizontal: SPACING.l,
    },
    emptyContainer: {
        flexGrow: 1,
    },
    empty: {
        flex: 1,
        justifyContent: "center",
        paddingHorizontal: SPACING.l,
    },
    sectionHeader: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.s,
        paddingTop: SPACING.l,
        paddingBottom: SPACING.s,
        paddingHorizontal: SPACING.l + SPACING.xs,
    },
    sectionTitle: {
        fontFamily: DISPLAY_FONT,
        fontSize: 20,
        fontWeight: "700",
        letterSpacing: -0.2,
        flexShrink: 1,
        minWidth: 0,
    },
    countPill: {
        minWidth: 28,
        height: 24,
        borderRadius: BORDER_RADIUS_FULL,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: SPACING.s,
    },
    countText: {
        fontFamily: DISPLAY_FONT,
        fontSize: 13,
        fontWeight: "700",
    },
})
