import { Fragment } from "react"
import { StyleSheet, View } from "react-native"
import Animated, { FadeOut } from "react-native-reanimated"
import Skeleton from "@/components/skeleton"
import { Card, RowDivider } from "@/components/ui"
import useThemes from "@/theme/useThemes"
import {
    BORDER_RADIUS_FULL,
    BORDER_RADIUS_M,
    BORDER_RADIUS_XL,
    MOTION,
    PHOTO_HEIGHT,
    SHEET_CTA_HEIGHT,
    SPACING,
} from "@/theme/tokens"

const INGREDIENT_WIDTHS = ["62%", "44%", "70%", "52%"] as const
const STEP_WIDTHS = ["85%", "60%", "75%"] as const

/** The same shapes in the same places as the recipe that comes in, so nothing jumps. */
export function RecipeBodySkeleton({ chips }: { chips: boolean }) {
    return (
        <View accessible accessibilityLabel="Loading the recipe">
            {chips && (
                <View style={styles.chips}>
                    <Skeleton style={styles.chip} />
                    <Skeleton delay={60} style={styles.chip} />
                </View>
            )}

            <Card style={styles.ingredients}>
                <View style={styles.header}>
                    <Skeleton delay={80} style={styles.headerIcon} />
                    <Skeleton delay={120} style={styles.heading} />
                </View>
                {INGREDIENT_WIDTHS.map((width, index) => (
                    <Fragment key={width}>
                        {index > 0 && <RowDivider />}
                        <View style={styles.ingredient}>
                            <Skeleton delay={160 + index * 60} style={[styles.line, { width }]} />
                        </View>
                    </Fragment>
                ))}
            </Card>

            <Skeleton delay={360} style={[styles.heading, styles.instructions]} />
            <Skeleton delay={400} style={styles.button} />
            <Card style={styles.steps}>
                {STEP_WIDTHS.map((width, index) => (
                    <View key={width} style={styles.step}>
                        <Skeleton delay={440 + index * 60} style={styles.stepBadge} />
                        <View style={styles.stepText}>
                            <Skeleton delay={460 + index * 60} style={styles.line} />
                            <Skeleton delay={480 + index * 60} style={[styles.line, { width }]} />
                        </View>
                    </View>
                ))}
            </Card>
        </View>
    )
}

/** The whole page, for when not even the title is known yet. Lies over the page and fades away from it. */
export function RecipePageSkeleton() {
    const { vars } = useThemes()

    return (
        <Animated.View
            exiting={FadeOut.duration(MOTION.enter)}
            style={[StyleSheet.absoluteFill, styles.page, { backgroundColor: vars.backgroundColor }]}
        >
            <Skeleton style={styles.photo} />
            <View style={[styles.body, { backgroundColor: vars.backgroundColor }]}>
                <Skeleton delay={60} style={styles.title} />
                <RecipeBodySkeleton chips />
            </View>
        </Animated.View>
    )
}

const styles = StyleSheet.create({
    chips: {
        flexDirection: "row",
        gap: SPACING.s,
        marginBottom: SPACING.xl,
    },
    chip: {
        width: 90,
        height: 32,
        borderRadius: BORDER_RADIUS_FULL,
    },
    ingredients: {
        paddingBottom: 6,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        marginBottom: SPACING.s,
    },
    headerIcon: {
        width: 40,
        height: 40,
        borderRadius: 40 * 0.34,
        borderCurve: "continuous",
    },
    heading: {
        width: 130,
        height: 20,
        borderRadius: BORDER_RADIUS_FULL,
    },
    ingredient: {
        height: 56,
        justifyContent: "center",
    },
    line: {
        height: 14,
        borderRadius: BORDER_RADIUS_FULL,
    },
    instructions: {
        marginTop: SPACING.xl + SPACING.s,
        marginBottom: SPACING.l + SPACING.xs,
    },
    button: {
        height: SHEET_CTA_HEIGHT,
        marginBottom: SPACING.l,
        borderRadius: BORDER_RADIUS_FULL,
    },
    steps: {
        gap: SPACING.xl,
    },
    step: {
        flexDirection: "row",
        gap: SPACING.m,
    },
    stepBadge: {
        width: 28,
        height: 28,
        borderRadius: 28 * 0.34,
        borderCurve: "continuous",
    },
    stepText: {
        flex: 1,
        gap: 9,
        paddingTop: 6,
    },
    page: {
        overflow: "hidden",
    },
    photo: {
        height: PHOTO_HEIGHT,
    },
    body: {
        marginTop: -BORDER_RADIUS_XL,
        paddingTop: BORDER_RADIUS_XL,
        paddingHorizontal: SPACING.l,
        borderTopLeftRadius: BORDER_RADIUS_XL,
        borderTopRightRadius: BORDER_RADIUS_XL,
        borderCurve: "continuous",
    },
    title: {
        width: "70%",
        height: 34,
        marginBottom: SPACING.m,
        borderRadius: BORDER_RADIUS_M,
    },
})
