import { Star } from "lucide-react-native"
import { PressableScale } from "pressto"
import { StyleSheet } from "react-native"
import { useRecipesStore } from "@/stores/useRecipesStore"
import useThemes from "@/hooks/themes/useThemes"
import LiquidGlassView from "@/components/native/liquidGlassView"
import { Recipe } from "@/types/generated/models/recipe"
import { BORDER_RADIUS_FULL } from "@/lib/theme"

type Props = {
    recipe: Recipe
}

const SIZE = 44

export default function FavoriteButton({ recipe }: Props) {
    const { vars } = useThemes()
    const { setFavoriteRecipes, favoriteRecipes } = useRecipesStore()

    const isFavorite = favoriteRecipes.some((favoriteRecipe) => favoriteRecipe.id === recipe.id)

    const handleAddToFavorites = async () => {
        if (isFavorite) {
            await setFavoriteRecipes(favoriteRecipes.filter((r) => r.id !== recipe.id))
        } else {
            await setFavoriteRecipes([...favoriteRecipes, recipe])
        }
    }

    return (
        <PressableScale
            onPress={handleAddToFavorites}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={isFavorite ? "Remove from favorites" : "Add to favorites"}
            accessibilityState={{ selected: isFavorite }}
        >
            <LiquidGlassView style={styles.button}>
                {/* Favourites wear the butter tint, like their section in the list. */}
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
