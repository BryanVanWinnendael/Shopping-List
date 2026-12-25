import { useState } from "react"
import { FlatList, StyleSheet, Text, View } from "react-native"
import { CalendarPlus, Trash2 } from "lucide-react-native"
import { PressableScale } from "pressto"
import CategoryIcon from "@/features/categories/components/categoryIcon"
import ListRefreshControl from "@/components/listRefreshControl"
import LoadError from "@/components/loadError"
import ScreenPlaceholder from "@/components/screenPlaceholder"
import { ProductRowSkeleton } from "@/components/skeleton"
import { Card, EmptyState, TintBadge } from "@/components/ui"
import useThemes from "@/theme/useThemes"
import useHeaderInset from "@/hooks/useHeaderInset"
import { AppErrorCode } from "@/lib/errors"
import { WeeklyProduct } from "@/types/generated/models/weekly_product"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_L, DISPLAY_FONT, SPACING, HEADER_HEIGHT } from "@/theme/tokens"

type Props = {
    deleteWeeklyProduct: (id: string | null | undefined) => void
    weeklyProducts: WeeklyProduct[]
    getWeeklyProducts: () => Promise<void>
    loading: boolean
    /** Why there is nothing to show. */
    error: AppErrorCode | null
    /** False while the screen slides in: only the placeholder shows then, to keep that smooth. */
    ready: boolean
}

const SKELETON_ROWS = Array.from({ length: 7 }, (_, index) => index)
const NO_PRODUCTS: WeeklyProduct[] = []
const DELETE_SIZE = 40

export default function WeeklyList({
    deleteWeeklyProduct,
    weeklyProducts,
    getWeeklyProducts,
    loading,
    error,
    ready,
}: Props) {
    const { vars } = useThemes()
    const headerInset = useHeaderInset()

    const [refreshing, setRefreshing] = useState(false)
    const isInitialLoading = loading && !refreshing && weeklyProducts.length === 0

    const onRefresh = async () => {
        setRefreshing(true)
        await getWeeklyProducts()
        setRefreshing(false)
    }

    const renderItem = (weeklyProduct: WeeklyProduct) => (
        <View style={[styles.row, { backgroundColor: vars.surfaceColor }, vars.cardShadow]}>
            <CategoryIcon category={weeklyProduct.category} />
            <Text style={[styles.title, { color: vars.textColor, fontSize: vars.textSize }]}>
                {weeklyProduct.product}
            </Text>
            <PressableScale
                onPress={() => deleteWeeklyProduct(weeklyProduct.id)}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${weeklyProduct.product} from the weekly list`}
                style={[styles.delete, { backgroundColor: vars.dangerSoftColor }]}
            >
                <Trash2 size={18} color={vars.dangerColor} strokeWidth={2.3} />
            </PressableScale>
        </View>
    )

    return (
        <View style={styles.container}>
            <View style={[styles.headerWrap, { paddingTop: headerInset }]}>
                <Card tint="butter" style={styles.infoBox}>
                    <TintBadge Icon={CalendarPlus} tint="butter" />
                    <Text style={[styles.infoText, { color: vars.tertiaryTextColor }]}>
                        Everything here is added to the shopping list every Friday.
                    </Text>
                </Card>
            </View>

            <View style={styles.list}>
                <FlatList
                    showsVerticalScrollIndicator={false}
                    automaticallyAdjustKeyboardInsets
                    contentContainerStyle={styles.content}
                    data={ready ? weeklyProducts : NO_PRODUCTS}
                    renderItem={({ item }) => renderItem(item)}
                    keyExtractor={(_, index) => String(index)}
                    ListEmptyComponent={
                        isInitialLoading || !ready ? undefined : error ? (
                            <LoadError
                                title="Couldn't load the weekly list"
                                error={error}
                                onRetry={onRefresh}
                                style={styles.empty}
                            />
                        ) : (
                            <EmptyState
                                mood="wave"
                                title="No weekly items yet"
                                body="Add the things you buy every week and they'll show up on the list each Friday."
                                style={styles.empty}
                            />
                        )
                    }
                    refreshControl={<ListRefreshControl refreshing={refreshing} onRefresh={onRefresh} offset={0} />}
                />

                {(isInitialLoading || !ready) && (
                    <ScreenPlaceholder top={SPACING.xs}>
                        {SKELETON_ROWS.map((index) => (
                            <ProductRowSkeleton key={index} index={index} detail={false} />
                        ))}
                    </ScreenPlaceholder>
                )}
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        width: "100%",
    },
    list: {
        flex: 1,
    },
    headerWrap: {
        marginHorizontal: SPACING.l,
        marginBottom: SPACING.s,
    },
    infoBox: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        paddingVertical: 14,
        paddingHorizontal: 14,
    },
    infoText: {
        flex: 1,
        fontSize: 15,
        lineHeight: 20,
        fontWeight: "500",
    },
    content: {
        paddingTop: SPACING.xs,
        paddingBottom: HEADER_HEIGHT + 85,
    },
    empty: {
        marginHorizontal: SPACING.l,
        marginTop: SPACING.s,
    },
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        minHeight: 72,
        paddingVertical: SPACING.m,
        paddingLeft: SPACING.m,
        paddingRight: SPACING.m,
        marginHorizontal: SPACING.l,
        marginVertical: 5,
        borderRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
    },
    title: {
        flex: 1,
        fontFamily: DISPLAY_FONT,
        fontWeight: "600",
    },
    delete: {
        width: DELETE_SIZE,
        height: DELETE_SIZE,
        borderRadius: BORDER_RADIUS_FULL,
        alignItems: "center",
        justifyContent: "center",
    },
})
