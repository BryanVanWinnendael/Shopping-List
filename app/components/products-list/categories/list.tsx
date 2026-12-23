import { ScrollView, StyleSheet, Text } from "react-native"
import { useMemo } from "react"
import { Product, Products } from "@/types/list"
import { BottomSheetButton } from "@/components/products-list/categories/bottomSheetButton"
import { CategoryRowGroup } from "@/components/products-list/categories/categoryRow"
import { EmptyState } from "@/components/ui"
import useThemes from "@/hooks/themes/useThemes"
import useHeaderInset from "@/hooks/useHeaderInset"
import { BAR_HEIGHT, DOCK_BOTTOM, SPACING } from "@/lib/theme"

type Props = {
    products: Products | null
    open: (product: Product) => void
}

export default function List({ products, open }: Props) {
    const { vars } = useThemes()
    const headerInset = useHeaderInset()

    const textProducts = useMemo(() => {
        if (!products) return []
        return Object.values(products).filter((product) => product.type === "text")
    }, [products])

    return (
        <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.listContent, { paddingTop: headerInset }]}
        >
            {textProducts.length === 0 ? (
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
                            <BottomSheetButton key={item.id} open={open} product={item} />
                        ))}
                    </CategoryRowGroup>
                </>
            )}
        </ScrollView>
    )
}

const styles = StyleSheet.create({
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
