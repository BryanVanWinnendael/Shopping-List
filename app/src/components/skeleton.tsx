import { Fragment, useEffect } from "react"
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native"
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withDelay,
    withRepeat,
    withSequence,
    withTiming,
} from "react-native-reanimated"

import { Card, RowDivider } from "@/components/ui"
import useThemes from "@/theme/useThemes"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_L, SPACING } from "@/theme/tokens"

const PULSE_DURATION = 1100
const DIM_OPACITY = 0.45

type SkeletonProps = {
    style?: StyleProp<ViewStyle>
    /** Stagger the pulse so stacked skeletons shimmer in sequence. */
    delay?: number
}

export default function Skeleton({ style, delay = 0 }: SkeletonProps) {
    const { vars } = useThemes()
    const opacity = useSharedValue(1)

    useEffect(() => {
        opacity.set(
            withDelay(
                delay,
                withRepeat(
                    withSequence(
                        withTiming(DIM_OPACITY, { duration: PULSE_DURATION / 2 }),
                        withTiming(1, { duration: PULSE_DURATION / 2 })
                    ),
                    -1
                )
            )
        )
    }, [delay, opacity])

    const animatedStyle = useAnimatedStyle(() => ({
        opacity: opacity.get(),
    }))

    return (
        <Animated.View
            style={[styles.base, { backgroundColor: vars.secondaryBackgroundColor }, style, animatedStyle]}
        />
    )
}

/** Matches a product card: white card, tinted badge on the left, name and "added by" stacked. `detail={false}` leaves out the second line. */
export function ProductRowSkeleton({ index = 0, detail = true }: { index?: number; detail?: boolean }) {
    const { vars } = useThemes()

    return (
        <View style={[styles.row, { backgroundColor: vars.surfaceColor }, vars.cardShadow]}>
            <Skeleton delay={index * 120} style={styles.rowIcon} />
            <View style={styles.rowText}>
                <Skeleton delay={index * 120 + 60} style={styles.rowTitle} />
                {detail && <Skeleton delay={index * 120 + 120} style={styles.rowSubtitle} />}
            </View>
        </View>
    )
}

/** Matches rows in one white card: a badge on the left, two lines of text, hairlines between them. */
export function RowGroupSkeleton({
    rows,
    badge,
    style,
}: {
    rows: number
    badge: number
    style?: StyleProp<ViewStyle>
}) {
    return (
        <Card style={[styles.group, style]}>
            {Array.from({ length: rows }, (_, index) => (
                <Fragment key={index}>
                    {index > 0 && <RowDivider inset={SPACING.l + badge + SPACING.m} />}
                    <View style={styles.groupRow}>
                        <Skeleton
                            delay={index * 120}
                            style={[styles.badge, { width: badge, height: badge, borderRadius: badge * 0.34 }]}
                        />
                        <View style={styles.rowText}>
                            <Skeleton delay={index * 120 + 60} style={styles.rowTitle} />
                            <Skeleton delay={index * 120 + 120} style={styles.rowSubtitle} />
                        </View>
                    </View>
                </Fragment>
            ))}
        </Card>
    )
}

const styles = StyleSheet.create({
    base: {
        overflow: "hidden",
    },
    row: {
        flexDirection: "row",
        alignItems: "center",
        minHeight: 72,
        paddingVertical: 12,
        paddingLeft: 12,
        paddingRight: 16,
        marginVertical: 5,
        gap: 12,
        borderRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
    },
    rowIcon: {
        width: 48,
        height: 48,
        borderRadius: 48 * 0.34,
        borderCurve: "continuous",
    },
    rowText: {
        flex: 1,
        gap: 8,
    },
    rowTitle: {
        height: 16,
        width: "55%",
        borderRadius: BORDER_RADIUS_FULL,
    },
    rowSubtitle: {
        height: 12,
        width: "30%",
        borderRadius: BORDER_RADIUS_FULL,
    },
    group: {
        padding: 0,
        paddingVertical: SPACING.xs,
    },
    groupRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        minHeight: 64,
        paddingHorizontal: SPACING.l,
    },
    badge: {
        borderCurve: "continuous",
    },
})
