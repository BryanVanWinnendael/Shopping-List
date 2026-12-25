import { StyleSheet, View } from "react-native"
import { useSharedValue } from "react-native-reanimated"
import Content from "@/features/recipes/components/details/content"
import { useBottomSheet } from "@/components/bottom-sheet/useBottomSheet"
import EditRecipeSheet from "@/features/recipes/components/form/editRecipeSheet"
import ParallaxPhoto from "@/components/parallaxPhoto"
import { useFlightTarget } from "@/components/photo-flight/usePhotoFlight"
import useThemes from "@/theme/useThemes"
import { Recipe } from "@/types/generated/models/recipe"
import Buttons from "@/features/recipes/components/details/buttons"
import LoadError from "@/components/loadError"
import Skeleton from "@/components/skeleton"
import { AppErrorCode } from "@/lib/errors"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_M, PHOTO_HEIGHT, SPACING } from "@/theme/tokens"

type Props = {
    id: string
    /** Null until it is loaded. */
    recipe: Recipe | null
    setRecipe: (recipe: Recipe) => void
    /** Why the recipe isn't there. */
    error: AppErrorCode | null
    onRetry: () => void
    openInstructions: () => void
}

export default function DetailsScreen({ id, recipe, setRecipe, error, onRetry, openInstructions }: Props) {
    const { vars } = useThemes()
    const editSheet = useBottomSheet()

    const scrollY = useSharedValue(0)
    // The card already knows the photo and the title, so those are there at once.
    const { preview, hidden, arrived, flyBack } = useFlightTarget(id)
    const title = recipe?.title ?? preview?.title

    return (
        <View style={[styles.container, { backgroundColor: vars.backgroundColor }]}>
            {title !== undefined ? (
                <View style={styles.content}>
                    <ParallaxPhoto
                        url={recipe ? recipe.banner : preview?.photo}
                        color={vars.tints.peach}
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
                </View>
            ) : error ? (
                <View style={styles.error}>
                    <LoadError title="Couldn't load the recipe" error={error} onRetry={onRetry} />
                </View>
            ) : (
                <DetailsSkeleton />
            )}

            {recipe && arrived && (
                <EditRecipeSheet sheetRef={editSheet.sheetRef} recipe={recipe} onChanged={setRecipe} />
            )}

            <Buttons
                recipe={recipe}
                visible={arrived}
                onLeave={() => flyBack(scrollY.get())}
                openEditor={editSheet.open}
            />
        </View>
    )
}

function DetailsSkeleton() {
    return (
        <View style={styles.content}>
            <Skeleton style={styles.skeletonBanner} />

            <View style={styles.skeletonBody}>
                <Skeleton delay={60} style={styles.skeletonTitle} />

                <View style={styles.skeletonMetaRow}>
                    <Skeleton delay={120} style={styles.skeletonMeta} />
                    <Skeleton delay={180} style={styles.skeletonMeta} />
                </View>

                <Skeleton delay={240} style={styles.skeletonLine} />
                <Skeleton delay={300} style={styles.skeletonLineShort} />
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
    },
    skeletonBody: {
        paddingTop: PHOTO_HEIGHT,
        paddingHorizontal: SPACING.l,
        paddingBottom: 80,
    },
    skeletonTitle: {
        height: 36,
        width: "70%",
        borderRadius: BORDER_RADIUS_M,
        marginTop: 8,
        marginBottom: 14,
    },
    skeletonMetaRow: {
        flexDirection: "row",
        gap: 8,
        marginBottom: 14,
    },
    skeletonMeta: {
        height: 30,
        width: 96,
        borderRadius: BORDER_RADIUS_FULL,
    },
    skeletonLine: {
        height: 16,
        width: "100%",
        borderRadius: BORDER_RADIUS_M,
        marginBottom: 10,
    },
    skeletonLineShort: {
        height: 16,
        width: "60%",
        borderRadius: BORDER_RADIUS_FULL,
    },
})
