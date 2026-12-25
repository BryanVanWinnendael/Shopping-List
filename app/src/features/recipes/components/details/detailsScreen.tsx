import { StyleSheet, View } from "react-native"
import { useSharedValue } from "react-native-reanimated"
import Content from "@/features/recipes/components/details/content"
import { useBottomSheet } from "@/components/bottom-sheet/useBottomSheet"
import EditRecipeSheet from "@/features/recipes/components/form/editRecipeSheet"
import ParallaxPhoto from "@/components/parallaxPhoto"
import { useFlightTarget } from "@/components/photo-flight/usePhotoFlight"
import useThemes from "@/theme/useThemes"
import { Recipe } from "@/types/generated/models/recipe"
import { RecipeSummary } from "@/types/generated/models/recipe_summary"
import Buttons from "@/features/recipes/components/details/buttons"
import LoadError from "@/components/loadError"
import { RecipePageSkeleton } from "@/components/recipeSkeleton"
import { AppErrorCode } from "@/lib/errors"
import { SPACING } from "@/theme/tokens"

type Props = {
    id: string
    /** Null until it is loaded. */
    recipe: Recipe | null
    /** What the list knows about it. */
    summary: RecipeSummary | null
    setRecipe: (recipe: Recipe) => void
    /** Why the recipe isn't there. */
    error: AppErrorCode | null
    onRetry: () => void
    openInstructions: () => void
}

export default function DetailsScreen({ id, recipe, summary, setRecipe, error, onRetry, openInstructions }: Props) {
    const { vars } = useThemes()
    const editSheet = useBottomSheet()

    const scrollY = useSharedValue(0)
    // The list already knows the photo and the title, so those are there at once.
    const { preview, hidden, arrived, flyBack } = useFlightTarget(id)
    const title = recipe?.title ?? preview?.title ?? summary?.title

    return (
        <View style={[styles.container, { backgroundColor: vars.backgroundColor }]}>
            {title !== undefined ? (
                <View style={styles.content}>
                    <ParallaxPhoto
                        url={recipe ? recipe.banner : (preview?.photo ?? summary?.banner)}
                        color={vars.tints.peach}
                        scrollY={scrollY}
                        hidden={hidden}
                    />

                    <Content
                        title={title}
                        titleHidden={hidden}
                        recipe={recipe}
                        summary={summary}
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
                <RecipePageSkeleton />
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
})
