import { StyleSheet, View } from "react-native"
import ScreenPlaceholder from "@/components/screenPlaceholder"
import Skeleton from "@/components/skeleton"
import { Card } from "@/components/ui"
import useHeaderInset from "@/hooks/useHeaderInset"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_M, SPACING } from "@/theme/tokens"

const CARDS = [0, 1, 2, 3]

/** Has the same sizes as RecipeSectionHeader and RecipeCard. */
export default function RecipeListSkeleton() {
    const headerInset = useHeaderInset(SPACING.xs)

    return (
        <ScreenPlaceholder top={headerInset} style={styles.toEdges}>
            <View style={styles.section}>
                <Skeleton style={styles.badge} />
                <Skeleton style={styles.sectionTitle} />
            </View>

            {CARDS.map((index) => (
                <Card key={index} style={styles.card}>
                    <Skeleton delay={index * 120} style={styles.image} />
                    <View style={styles.body}>
                        <View style={styles.titleLine}>
                            <Skeleton delay={index * 120 + 60} style={styles.title} />
                        </View>
                        <Skeleton delay={index * 120 + 120} style={styles.meta} />
                    </View>
                </Card>
            ))}
        </ScreenPlaceholder>
    )
}

const styles = StyleSheet.create({
    // The screen has side padding; without this the shadows are cut off.
    toEdges: {
        left: -SPACING.l,
        right: -SPACING.l,
    },
    section: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        marginTop: SPACING.s,
        marginBottom: SPACING.m,
        paddingHorizontal: 4,
    },
    badge: {
        width: 30,
        height: 30,
        borderRadius: 30 * 0.34,
        borderCurve: "continuous",
    },
    sectionTitle: {
        width: 120,
        height: 18,
        borderRadius: BORDER_RADIUS_FULL,
    },
    card: {
        padding: 8,
        marginBottom: SPACING.l,
    },
    image: {
        width: "100%",
        height: 170,
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
    },
    body: {
        paddingHorizontal: 10,
        paddingTop: SPACING.m,
        paddingBottom: 8,
        gap: SPACING.s,
    },
    titleLine: {
        height: 23,
        justifyContent: "center",
    },
    title: {
        width: "70%",
        height: 16,
        borderRadius: BORDER_RADIUS_FULL,
    },
    meta: {
        width: "50%",
        height: 26,
        borderRadius: BORDER_RADIUS_FULL,
    },
})
