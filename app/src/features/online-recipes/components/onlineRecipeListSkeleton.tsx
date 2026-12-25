import { StyleSheet, View } from "react-native"
import ScreenPlaceholder from "@/components/screenPlaceholder"
import Skeleton from "@/components/skeleton"
import { Card } from "@/components/ui"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_M, SPACING } from "@/theme/tokens"

const CARDS = [0, 1, 2, 3]

/** Has the same sizes as OnlineRecipeCard. */
export default function OnlineRecipeListSkeleton({ top }: { top: number }) {
    return (
        <ScreenPlaceholder top={top}>
            {CARDS.map((index) => (
                <Card key={index} style={styles.card}>
                    <Skeleton delay={index * 120} style={styles.image} />
                    <View style={styles.titleLine}>
                        <Skeleton delay={index * 120 + 60} style={styles.title} />
                    </View>
                </Card>
            ))}
        </ScreenPlaceholder>
    )
}

const styles = StyleSheet.create({
    card: {
        padding: SPACING.s,
        marginBottom: SPACING.l,
    },
    image: {
        width: "100%",
        height: 170,
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
    },
    titleLine: {
        height: 22,
        justifyContent: "center",
        marginHorizontal: SPACING.s,
        marginTop: SPACING.m,
        marginBottom: SPACING.s,
    },
    title: {
        width: "70%",
        height: 16,
        borderRadius: BORDER_RADIUS_FULL,
    },
})
