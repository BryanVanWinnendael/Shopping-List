import { ScrollView, StyleSheet, Text, View } from "react-native"
import { useMemo } from "react"
import { Product, Products } from "@/features/shopping-list/types"
import CategoryListSkeleton from "@/features/categories/components/categoryListSkeleton"
import { CategoryRow } from "@/features/categories/components/categoryRow"
import { CategoryRowGroup } from "@/features/categories/components/categoryRow"
import { EmptyState } from "@/components/ui"
import useThemes from "@/theme/useThemes"
import useHeaderInset from "@/hooks/useHeaderInset"
import { BAR_HEIGHT, DOCK_BOTTOM, SPACING } from "@/theme/tokens"

type Props = {
    products: Products | null
    /** False while the screen slides in: only the placeholder shows then, to keep that smooth. */
    ready: boolean
    open: (product: Product) => void
}

export default function ProductCategoryList({ products, ready, open }: Props) {
    const { vars } = useThemes()
    const headerInset = useHeaderInset()

    const textProducts = useMemo(() => {
        if (!products) return []
        return Object.values(products).filter((product) => product.type === "text")
    }, [products])

    return (
        <View style={styles.container}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[styles.listContent, { paddingTop: headerInset }]}
            >
                {!ready ? null : textProducts.length === 0 ? (
                    <EmptyState
                        mood="sleepy"
                        tint="mint"
                        title="Nothing to sort"
                        body="Products on the shopping list show up here so you can fix their category."
                    />
                ) : (
                    <>
                        <Text style={[styles.hint, { color: vars.secondaryTextColor }]}>
                            Tap a product to correct its category. Corrections teach the model.
                        </Text>
                        <CategoryRowGroup>
                            {textProducts.map((item) => (
                                <CategoryRow
                                    key={item.id}
                                    name={item.name}
                                    category={item.category}
                                    detail={`added by ${item.user}`}
                                    onPress={() => open(item)}
                                />
                            ))}
                        </CategoryRowGroup>
                    </>
                )}
            </ScrollView>

            {!ready && <CategoryListSkeleton top={headerInset} />}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    listContent: {
        paddingBottom: BAR_HEIGHT + DOCK_BOTTOM + SPACING.xl,
    },
    hint: {
        fontSize: 14,
        lineHeight: 19,
        marginHorizontal: 4,
        marginBottom: SPACING.m,
    },
})
