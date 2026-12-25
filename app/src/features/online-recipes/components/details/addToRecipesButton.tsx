import { useState } from "react"
import { ActivityIndicator, Alert, StyleSheet } from "react-native"
import { router } from "expo-router"
import Toast from "react-native-toast-message"
import { PressableScale } from "pressto"
import { BookmarkPlus } from "lucide-react-native"

import useThemes from "@/theme/useThemes"
import { saveOnlineRecipe } from "@/features/online-recipes/saveOnlineRecipe"
import { delay } from "@/lib/utils"
import { BORDER_RADIUS_FULL } from "@/theme/tokens"
import { OnlineRecipeDetails } from "@/types/generated/models/online_recipe_details"

// Matches RoundButton (44pt) next to it; the save action is the one filled with the accent.
const BUTTON_SIZE = 44
const ICON_SIZE = 19

type Props = {
    recipe: OnlineRecipeDetails
}

export default function AddToRecipesButton({ recipe }: Props) {
    const { vars } = useThemes()
    const [saving, setSaving] = useState(false)

    const save = async () => {
        Toast.show({ type: "success", text1: "Saving Recipe...", autoHide: false })
        setSaving(true)

        try {
            const saved = await saveOnlineRecipe(recipe)
            await delay(2000)

            if (!saved) return Toast.show({ type: "error", text1: "Failed to save Recipe" })

            Toast.show({ type: "success", text1: "Recipe saved successfully" })
            router.replace("/recipes")
        } catch {
            Toast.show({ type: "error", text1: "Failed to save Recipe" })
        } finally {
            setSaving(false)
        }
    }

    const confirmSave = () =>
        Alert.alert("Save Recipe", `"${recipe.title}" will be added to your recipes.`, [
            { text: "Cancel", style: "cancel" },
            { text: "Save", onPress: save },
        ])

    return (
        <PressableScale
            enabled={!saving}
            onPress={confirmSave}
            accessibilityRole="button"
            accessibilityLabel="Save to my recipes"
            accessibilityState={{ busy: saving, disabled: saving }}
            hitSlop={6}
            style={[styles.button, { backgroundColor: vars.accentColor }, vars.floatShadow]}
        >
            {saving ? (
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
