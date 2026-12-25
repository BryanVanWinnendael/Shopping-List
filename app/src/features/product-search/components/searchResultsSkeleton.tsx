import { StyleSheet, View } from "react-native"
import ScreenPlaceholder from "@/components/screenPlaceholder"
import Skeleton from "@/components/skeleton"
import { Card } from "@/components/ui"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_M, SPACING } from "@/theme/tokens"

const CARDS = [0, 1, 2, 3, 4, 5, 6]

/** Has the same sizes as SearchResult. */
export default function SearchResultsSkeleton({ top }: { top: number }) {
    return (
        <ScreenPlaceholder top={top}>
            {CARDS.map((index) => (
                <Card key={index} style={styles.card}>
                    <Skeleton delay={index * 120} style={styles.image} />
                    <View style={styles.info}>
                        <Skeleton delay={index * 120 + 60} style={styles.name} />
                        <Skeleton delay={index * 120 + 90} style={styles.brand} />
                        <Skeleton delay={index * 120 + 120} style={styles.category} />
                    </View>
                </Card>
            ))}
        </ScreenPlaceholder>
    )
}

const styles = StyleSheet.create({
    card: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        padding: SPACING.m,
        marginBottom: SPACING.m,
    },
    image: {
        width: 64,
        height: 64,
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
    },
    info: {
        flex: 1,
        gap: 7,
    },
    name: {
        width: "65%",
        height: 16,
        borderRadius: BORDER_RADIUS_FULL,
    },
    brand: {
        width: "35%",
        height: 12,
        borderRadius: BORDER_RADIUS_FULL,
    },
    category: {
        width: "45%",
        height: 20,
        borderRadius: BORDER_RADIUS_FULL,
    },
})
