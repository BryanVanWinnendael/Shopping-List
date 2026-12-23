import { useState } from "react"
import { FlatList, StyleSheet, Text, View } from "react-native"
import { CalendarPlus, Trash2 } from "lucide-react-native"
import { PressableScale } from "pressto"
import CategoryIcon from "@/components/categoryIcon"
import ListRefreshControl from "@/components/native/listRefreshControl"
import { ProductRowSkeleton } from "@/components/native/skeleton"
import { Card, EmptyState, TintBadge } from "@/components/ui"
import useThemes from "@/hooks/themes/useThemes"
import useHeaderInset from "@/hooks/useHeaderInset"
import { WeeklyProduct } from "@/types/generated/models/weekly_product"
import { HEADER_HEIGHT } from "@/lib/constants"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_L, DISPLAY_FONT, SPACING } from "@/lib/theme"

type Props = {
    deleteWeeklyProduct: (id: string | null | undefined) => void
    weeklyProducts: WeeklyProduct[]
    getWeeklyProducts: () => Promise<void>
    loading: boolean
}

const SKELETON_ROWS = Array.from({ length: 7 }, (_, index) => index)
const DELETE_SIZE = 40

function SkeletonRows() {
    return (
        <>
            {SKELETON_ROWS.map((index) => (
                <ProductRowSkeleton key={`skeleton-${index}`} index={index} />
            ))}
        </>
    )
}

export default function List({ deleteWeeklyProduct, weeklyProducts, getWeeklyProducts, loading }: Props) {
    const { vars } = useThemes()
    const headerInset = useHeaderInset()

    const [refreshing, setRefreshing] = useState(false)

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

            <FlatList
                showsVerticalScrollIndicator={false}
                automaticallyAdjustKeyboardInsets
                contentContainerStyle={styles.content}
                data={weeklyProducts}
                renderItem={({ item }) => renderItem(item)}
                keyExtractor={(_, index) => String(index)}
                ListEmptyComponent={
                    loading && weeklyProducts.length === 0 ? (
                        <SkeletonRows />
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
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        width: "100%",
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
