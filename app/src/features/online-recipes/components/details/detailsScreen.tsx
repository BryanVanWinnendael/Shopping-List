import { StyleSheet, View } from "react-native"
import { useSharedValue } from "react-native-reanimated"
import Buttons from "@/features/online-recipes/components/details/buttons"
import Content from "@/features/online-recipes/components/details/content"
import ParallaxPhoto, { PHOTO_HEIGHT } from "@/components/parallaxPhoto"
import useThemes from "@/theme/useThemes"
import Skeleton from "@/components/skeleton"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_L, BORDER_RADIUS_M, BORDER_RADIUS_XL, SPACING } from "@/theme/tokens"
import { OnlineRecipeDetails } from "@/types/generated/models/online_recipe_details"

type Props = {
    recipe: OnlineRecipeDetails | null
    openInstructions: () => void
}

export default function DetailsScreen({ recipe, openInstructions }: Props) {
    const { vars } = useThemes()

    const scrollY = useSharedValue(0)

    return (
        <View style={[styles.container, { backgroundColor: vars.backgroundColor }]}>
            {recipe ? (
                <>
                    <ParallaxPhoto url={recipe?.image} color={vars.tints.sky} scrollY={scrollY} />
                    <Content recipe={recipe} open={openInstructions} scrollY={scrollY} />
                </>
            ) : (
                <DetailsSkeleton />
            )}

            <Buttons recipe={recipe} />
        </View>
    )
}

function DetailsSkeleton() {
    const { vars } = useThemes()

    return (
        <View style={styles.content}>
            <Skeleton style={styles.skeletonBanner} />

            <View style={[styles.skeletonBody, { backgroundColor: vars.backgroundColor }]}>
                <Skeleton delay={60} style={styles.skeletonTitle} />

                <View style={styles.skeletonMetaRow}>
                    <Skeleton delay={120} style={styles.skeletonMeta} />
                    <Skeleton delay={180} style={styles.skeletonMeta} />
                </View>

                <Skeleton delay={240} style={styles.skeletonCard} />
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        flex: 1,
    },
    skeletonBanner: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: PHOTO_HEIGHT,
        borderRadius: 0,
    },
    skeletonBody: {
        flex: 1,
        marginTop: PHOTO_HEIGHT - BORDER_RADIUS_XL,
        borderTopLeftRadius: BORDER_RADIUS_XL,
        borderTopRightRadius: BORDER_RADIUS_XL,
        borderCurve: "continuous",
        paddingTop: BORDER_RADIUS_XL,
        paddingHorizontal: SPACING.l,
    },
    skeletonTitle: {
        height: 34,
        width: "70%",
        borderRadius: BORDER_RADIUS_M,
        marginBottom: SPACING.m,
    },
    skeletonMetaRow: {
        flexDirection: "row",
        gap: SPACING.s,
        marginBottom: SPACING.xl,
    },
    skeletonMeta: {
        height: 32,
        width: 90,
        borderRadius: BORDER_RADIUS_FULL,
    },
    skeletonCard: {
        height: 220,
        width: "100%",
        borderRadius: BORDER_RADIUS_L,
    },
})
