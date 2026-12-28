import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native"
import CategoryListSkeleton from "@/features/categories/components/categoryListSkeleton"
import { CategoryRow } from "@/features/categories/components/categoryRow"
import { CategoryRowGroup } from "@/features/categories/components/categoryRow"
import LoadError from "@/components/loadError"
import { EmptyState } from "@/components/ui"
import useThemes from "@/theme/useThemes"
import useHeaderInset from "@/hooks/useHeaderInset"
import { AppErrorCode } from "@/lib/errors"
import { WeeklyProduct } from "@/types/generated/models/weekly_product"
import { SPACING } from "@/theme/tokens"

type Props = {
    /** Null until the first answer. */
    weeklyProducts: WeeklyProduct[] | null
    /** Why there is nothing to show. */
    error: AppErrorCode | null
    /** False while the screen slides in: only the placeholder shows then, to keep that smooth. */
    ready: boolean
    open: (weeklyProduct: WeeklyProduct) => void
    refreshing: boolean
    refresh: () => void
}

export default function WeeklyCategoryList({ weeklyProducts, error, ready, refresh, refreshing, open }: Props) {
    const { vars } = useThemes()
    const headerInset = useHeaderInset()
    const shown = ready ? weeklyProducts : null
    const shownError = ready ? error : null

    return (
        <View style={styles.container}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[styles.content, { paddingTop: headerInset }]}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={vars.secondaryTextColor} />
                }
            >
                {shownError ? (
                    <LoadError
                        title="Couldn't load the weekly products"
                        error={shownError}
                        onRetry={refresh}
                        tint="butter"
                    />
                ) : !shown ? null : shown.length === 0 ? (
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
                            {shown.map((item, i) => (
                                <CategoryRow
                                    key={String(i)}
                                    name={item.product}
                                    category={item.category}
                                    detail={item.user ? `added by ${item.user}` : undefined}
                                    onPress={() => open(item)}
                                />
                            ))}
                        </CategoryRowGroup>
                    </>
                )}
            </ScrollView>

            {!shown && !shownError && <CategoryListSkeleton top={headerInset} />}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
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
