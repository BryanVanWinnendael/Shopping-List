import { Star } from "lucide-react-native"
import { PressableScale } from "pressto"
import { StyleSheet } from "react-native"
import { useRecipesStore } from "@/features/recipes/useRecipesStore"
import useThemes from "@/theme/useThemes"
import LiquidGlassView from "@/components/liquidGlassView"
import { Recipe } from "@/types/generated/models/recipe"
import { BORDER_RADIUS_FULL } from "@/theme/tokens"

type Props = {
    recipe: Recipe
}

const SIZE = 44

export default function FavoriteButton({ recipe }: Props) {
    const { vars } = useThemes()
    const { favoriteRecipes, toggleFavorite } = useRecipesStore()

    const isFavorite = favoriteRecipes.some((favoriteRecipe) => favoriteRecipe.id === recipe.id)

    return (
        <PressableScale
            onPress={() => toggleFavorite(recipe)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={isFavorite ? "Remove from favorites" : "Add to favorites"}
            accessibilityState={{ selected: isFavorite }}
        >
            <LiquidGlassView style={styles.button}>
                {/* Favorites wear the butter tint, like their section in the list. */}
                <Star
                    size={19}
                    strokeWidth={2.3}
                    color={isFavorite ? vars.dots.butter : vars.textColor}
                    fill={isFavorite ? vars.dots.butter : "transparent"}
                />
            </LiquidGlassView>
        </PressableScale>
    )
}

const styles = StyleSheet.create({
    button: {
        width: SIZE,
        height: SIZE,
        borderRadius: BORDER_RADIUS_FULL,
        justifyContent: "center",
        alignItems: "center",
    },
})
