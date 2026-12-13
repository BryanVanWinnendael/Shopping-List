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
import Animated, { useAnimatedScrollHandler } from "react-native-reanimated"
import { Product as ProductType } from "@/types/list"
import { useProductsListStore } from "@/stores/useProductsListStore"
import Product from "@/components/products-list/product"
import { ProductRowSkeleton } from "@/components/native/skeleton"
import useThemes from "@/hooks/themes/useThemes"
import { Category } from "@/types/generated/models/category"
import { HEADER_HEIGHT } from "@/lib/constants"

const SKELETON_ROWS = Array.from({ length: 7 }, (_, index) => index)

// A recipe block keeps its position based on when its oldest product was added,
// so deleting any other product in the group leaves the block where it is.
const addedAt = (items: ProductType[]) => Math.min(...items.map((item) => item.date))

const keyExtractor = (item: Row) => item.key

type Props = {
    openSearchProductsBottomSheet: () => void
    openEditModal: () => void
    setProduct: (product: ProductType) => void
    searchProduct: (product: string, category: Category) => void
    setQuery: (query: string | null) => void
    // A Reanimated scroll handler (UI thread) or a plain JS one.
    onScroll: ((event: NativeSyntheticEvent<NativeScrollEvent>) => void) | ReturnType<typeof useAnimatedScrollHandler>
}

type Row =
    | { kind: "header"; key: string; title: string; count: number }
    | { kind: "product"; key: string; product: ProductType }

function SectionHeader({ title, count }: { title: string; count: number }) {
    const { vars } = useThemes()

    return (
        <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: vars.textColor }]} numberOfLines={1}>
                {title}
            </Text>
            <View style={[styles.countPill, { backgroundColor: vars.secondaryBackgroundColor }]}>
                <Text style={[styles.countText, { color: vars.secondaryTextColor }]}>{count}</Text>
            </View>
        </View>
    )
}

export default function List({
    openSearchProductsBottomSheet,
    openEditModal,
    setProduct,
    searchProduct,
    setQuery,
    onScroll,
}: Props) {
    const products = useProductsListStore((state) => state.products)
    const scrollRef = useRef<FlatList>(null)

    // Keep the latest callbacks in a ref so the row props stay stable and the
    // memoized rows don't all re-render whenever the parent does.
    const callbacks = useRef({ setProduct, openEditModal, openSearchProductsBottomSheet, searchProduct, setQuery })
    callbacks.current = { setProduct, openEditModal, openSearchProductsBottomSheet, searchProduct, setQuery }

    const rowActions = useMemo(
        () => ({
            openEditProductModal: (product: ProductType) => {
                callbacks.current.setProduct(product)
                callbacks.current.openEditModal()
            },
            openSearchProductsBottomSheet: () => callbacks.current.openSearchProductsBottomSheet(),
            searchProduct: (name: string, category: Category) => callbacks.current.searchProduct(name, category),
            setQuery: (query: string | null) => callbacks.current.setQuery(query),
        }),
        []
    )

    const renderItem = useCallback(
        ({ item }: ListRenderItemInfo<Row>) =>
            item.kind === "header" ? (
                <SectionHeader title={item.title} count={item.count} />
            ) : (
                <Product product={item.product} scrollRef={scrollRef} {...rowActions} />
            ),
        [rowActions]
    )

    const rows = useMemo<Row[] | null>(() => {
        if (!products) return null

        const groups = new Map<string, ProductType[]>()
        const ungrouped: ProductType[] = []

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

        const toProductRow = (product: ProductType): Row => ({ kind: "product", key: product.id, product })

        // No recipe items: plain product rows, no headers.
        if (groups.size === 0) return ungrouped.map(toProductRow)

        // Order the blocks by when each recipe was added, not by whichever of its
        // products happens to sort first: that position comes from the product
        // list's category sort, so deleting the anchoring product used to make the
        // whole block jump elsewhere.
        const orderedRecipes = [...groups.entries()].sort(([, a], [, b]) => addedAt(a) - addedAt(b))

        const result: Row[] = []

        if (ungrouped.length > 0) {
            result.push({ kind: "header", key: "header-ungrouped", title: "Shopping list", count: ungrouped.length })
            result.push(...ungrouped.map(toProductRow))
        }

        for (const [recipeId, items] of orderedRecipes) {
            result.push({
                kind: "header",
                key: `header-${recipeId}`,
                title: items[0].recipe!.title,
                count: items.length,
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
                contentContainerStyle={styles.contentContainer}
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
            contentContainerStyle={styles.contentContainer}
            renderItem={renderItem}
        />
    )
}

const styles = StyleSheet.create({
    contentContainer: {
        paddingTop: HEADER_HEIGHT,
        paddingBottom: HEADER_HEIGHT + 85,
    },
    sectionHeader: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingVertical: 8,
        paddingHorizontal: 16,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: "700",
        flex: 1,
        minWidth: 0,
    },
    countPill: {
        minWidth: 24,
        height: 20,
        borderRadius: 10,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 7,
    },
    countText: {
        fontSize: 11,
        fontWeight: "600",
    },
})
