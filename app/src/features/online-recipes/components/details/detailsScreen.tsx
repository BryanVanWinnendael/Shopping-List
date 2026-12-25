import { StyleSheet, View } from "react-native"
import { useSharedValue } from "react-native-reanimated"
import Buttons from "@/features/online-recipes/components/details/buttons"
import Content from "@/features/online-recipes/components/details/content"
import ParallaxPhoto from "@/components/parallaxPhoto"
import { useFlightTarget } from "@/components/photo-flight/usePhotoFlight"
import useThemes from "@/theme/useThemes"
import LoadError from "@/components/loadError"
import Skeleton from "@/components/skeleton"
import { AppErrorCode } from "@/lib/errors"
import {
    BORDER_RADIUS_FULL,
    BORDER_RADIUS_L,
    BORDER_RADIUS_M,
    BORDER_RADIUS_XL,
    PHOTO_HEIGHT,
    SPACING,
} from "@/theme/tokens"
import { OnlineRecipeDetails } from "@/types/generated/models/online_recipe_details"

type Props = {
    url?: string
    recipe: OnlineRecipeDetails | null
    /** Why the recipe isn't there. */
    error: AppErrorCode | null
    onRetry: () => void
    openInstructions: () => void
}

export default function DetailsScreen({ url, recipe, error, onRetry, openInstructions }: Props) {
    const { vars } = useThemes()

    const scrollY = useSharedValue(0)
    // The card already knows the photo and the title, so those are there at once.
    const { preview, hidden, arrived, flyBack } = useFlightTarget(url)
    const title = recipe?.title ?? preview?.title

    return (
        <View style={[styles.container, { backgroundColor: vars.backgroundColor }]}>
            {title !== undefined ? (
                <>
                    <ParallaxPhoto
                        url={recipe ? recipe.image : preview?.photo}
                        color={vars.tints.sky}
                        scrollY={scrollY}
                        hidden={hidden}
                    />
                    <Content
                        title={title}
                        titleHidden={hidden}
                        recipe={recipe}
                        error={error}
                        onRetry={onRetry}
                        ready={arrived}
                        open={openInstructions}
                        scrollY={scrollY}
                    />
                </>
            ) : error ? (
                <View style={styles.error}>
                    <LoadError title="Couldn't load the recipe" error={error} onRetry={onRetry} />
                </View>
            ) : (
                <DetailsSkeleton />
            )}

            <Buttons recipe={recipe} visible={arrived} onLeave={() => flyBack(scrollY.get())} />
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
    error: {
        flex: 1,
        justifyContent: "center",
        paddingHorizontal: SPACING.l,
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
