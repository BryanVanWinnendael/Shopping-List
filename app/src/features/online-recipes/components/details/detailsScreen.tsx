import { useMemo } from "react"
import { StyleSheet, View } from "react-native"
import { useSharedValue } from "react-native-reanimated"
import Buttons from "@/features/online-recipes/components/details/buttons"
import Content from "@/features/recipes/components/details/content"
import { RecipePage } from "@/features/recipes/types"
import ParallaxPhoto from "@/components/parallaxPhoto"
import { useFlightTarget } from "@/components/photo-flight/usePhotoFlight"
import useThemes from "@/theme/useThemes"
import LoadError from "@/components/loadError"
import { RecipePageSkeleton } from "@/components/recipeSkeleton"
import { AppErrorCode } from "@/lib/errors"
import { SPACING } from "@/theme/tokens"
import { OnlineRecipeDetails } from "@/types/generated/models/online_recipe_details"

type Props = {
    url?: string
    recipe: OnlineRecipeDetails | null
    /** Why the recipe isn't there. */
    error: AppErrorCode | null
    onRetry: () => void
    openInstructions: () => void
}

/** As a recipe of the app, so both have the same page. */
const toPage = ({ ingredients, source, ...recipe }: OnlineRecipeDetails): RecipePage => ({
    ...recipe,
    id: source,
    source,
    public: true,
    ingredients: (ingredients ?? []).map((product) => ({ product, type: "text" })),
})

export default function DetailsScreen({ url, recipe, error, onRetry, openInstructions }: Props) {
    const { vars } = useThemes()

    const page = useMemo(() => recipe && toPage(recipe), [recipe])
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
                        recipe={page}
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
                <RecipePageSkeleton />
            )}

            <Buttons recipe={recipe} visible={arrived} onLeave={() => flyBack(scrollY.get())} />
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
