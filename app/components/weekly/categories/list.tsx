import { RefreshControl, ScrollView, StyleSheet, Text } from "react-native"
import { BottomSheetButton } from "@/components/weekly/categories/bottomSheetButton"
import { CategoryRowGroup } from "@/components/products-list/categories/categoryRow"
import { EmptyState } from "@/components/ui"
import useThemes from "@/hooks/themes/useThemes"
import useHeaderInset from "@/hooks/useHeaderInset"
import { CronProduct } from "@/types/generated/models/cron_product"
import { SPACING } from "@/lib/theme"

type Props = {
    cronProducts: CronProduct[]
    open: (cronProduct: CronProduct) => void
    refreshing: boolean
    refresh: () => void
}

export default function List({ cronProducts, refresh, refreshing, open }: Props) {
    const { vars } = useThemes()
    const headerInset = useHeaderInset()

    return (
        <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.content, { paddingTop: headerInset }]}
            refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={vars.secondaryTextColor} />
            }
        >
            {cronProducts.length === 0 ? (
                <EmptyState
                    mood="sleepy"
                    tint="butter"
                    title="No weekly products"
                    body="Items on the weekly list show up here so you can fix their category."
                />
            ) : (
                <>
                    <Text style={[styles.hint, { color: vars.secondaryTextColor }]}>
                        Tap a weekly item to correct its category.
                    </Text>
                    <CategoryRowGroup>
                        {cronProducts.map((item, i) => (
                            <BottomSheetButton key={String(i)} cronProduct={item} open={open} />
                        ))}
                    </CategoryRowGroup>
                </>
            )}
        </ScrollView>
    )
}

const styles = StyleSheet.create({
    content: {
        paddingBottom: 50,
    },
    hint: {
        fontSize: 14,
        lineHeight: 19,
        marginHorizontal: 4,
        marginBottom: SPACING.m,
    },
})
