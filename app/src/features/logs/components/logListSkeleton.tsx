import { StyleSheet, View } from "react-native"
import ScreenPlaceholder from "@/components/screenPlaceholder"
import Skeleton, { RowGroupSkeleton } from "@/components/skeleton"
import { Card } from "@/components/ui"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_M, SPACING } from "@/theme/tokens"

const CHIPS = [64, 92, 84, 120]

/** Has the same sizes as Overview, Filters and the rows of one day. */
export default function LogListSkeleton({ top }: { top: number }) {
    return (
        <ScreenPlaceholder top={top}>
            <Card style={styles.overview}>
                <View style={styles.summary}>
                    <Skeleton style={styles.headline} />
                    <Skeleton delay={60} style={styles.line} />
                </View>
                <Skeleton delay={120} style={styles.bars} />
            </Card>

            <View style={styles.chips}>
                {CHIPS.map((width, index) => (
                    <Skeleton key={width} delay={index * 60} style={[styles.chip, { width }]} />
                ))}
            </View>

            <View style={styles.day}>
                <Skeleton style={styles.dayTitle} />
            </View>
            <RowGroupSkeleton rows={7} badge={38} style={styles.rows} />
        </ScreenPlaceholder>
    )
}

const styles = StyleSheet.create({
    overview: {
        gap: SPACING.l,
    },
    summary: {
        height: 51,
        justifyContent: "center",
        gap: SPACING.s,
    },
    headline: {
        width: 110,
        height: 24,
        borderRadius: BORDER_RADIUS_FULL,
    },
    line: {
        width: 190,
        height: 14,
        borderRadius: BORDER_RADIUS_FULL,
    },
    bars: {
        height: 48,
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
    },
    chips: {
        flexDirection: "row",
        gap: SPACING.s,
        paddingVertical: SPACING.m,
    },
    chip: {
        height: 44,
        borderRadius: BORDER_RADIUS_FULL,
    },
    day: {
        height: 24,
        justifyContent: "center",
        marginTop: SPACING.m,
        marginBottom: SPACING.s,
    },
    dayTitle: {
        width: 90,
        height: 18,
        borderRadius: BORDER_RADIUS_FULL,
    },
    rows: {
        paddingVertical: 0,
    },
})
