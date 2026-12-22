import { useCallback } from "react"
import { ActivityIndicator, Alert, StyleSheet } from "react-native"
import { router } from "expo-router"
import Toast from "react-native-toast-message"
import { PressableScale } from "pressto"
import { BookmarkPlus } from "lucide-react-native"

import useThemes from "@/hooks/themes/useThemes"
import useOnlineRecipeDetails from "@/hooks/recipes/useOnlineRecipeDetails"
import { delay } from "@/lib/utils"
import { BORDER_RADIUS_FULL } from "@/lib/theme"
import { OnlineRecipeDetails } from "@/types/generated/models/online_recipe_details"

// Matches RoundButton (44pt) next to it; the save action is the one filled with the accent.
const BUTTON_SIZE = 44
const ICON_SIZE = 19

type Props = {
    recipe: OnlineRecipeDetails
}

export default function AddToRecipesButton({ recipe }: Props) {
    const { vars } = useThemes()
    const { actions, states } = useOnlineRecipeDetails()

    const saveRecipe = useCallback(async () => {
        Toast.show({
            type: "success",
            text1: "Saving Recipe...",
            autoHide: false,
        })

        actions.setLoading(true)

        try {
            const response = await actions.addOnlineRecipeToRecipes(recipe)

            await delay(2000)

            if (!response) {
                Toast.show({ type: "error", text1: "Failed to save Recipe" })
                return
            }

            Toast.show({ type: "success", text1: "Recipe saved successfully" })
            router.replace("/recipes")
        } catch {
            Toast.show({ type: "error", text1: "Failed to save Recipe" })
        } finally {
            actions.setLoading(false)
        }
    }, [actions, recipe])

    const confirmSave = useCallback(() => {
        Alert.alert("Save Recipe", `"${recipe.title}" will be added to your recipes.`, [
            { text: "Cancel", style: "cancel" },
            { text: "Save", onPress: saveRecipe },
        ])
    }, [recipe.title, saveRecipe])

    return (
        <PressableScale
            enabled={!states.loading}
            onPress={confirmSave}
            accessibilityRole="button"
            accessibilityLabel="Save to my recipes"
            accessibilityState={{ busy: states.loading, disabled: states.loading }}
            hitSlop={6}
            style={[styles.button, { backgroundColor: vars.accentColor }, vars.floatShadow]}
        >
            {states.loading ? (
                <ActivityIndicator color={vars.onAccentColor} />
            ) : (
                <BookmarkPlus size={ICON_SIZE} strokeWidth={2.3} color={vars.onAccentColor} />
            )}
        </PressableScale>
    )
}

const styles = StyleSheet.create({
    button: {
        justifyContent: "center",
        alignItems: "center",
        width: BUTTON_SIZE,
        height: BUTTON_SIZE,
        borderRadius: BORDER_RADIUS_FULL,
    },
})
