import { RefObject, useState } from "react"
import { ActivityIndicator, Alert, StyleSheet } from "react-native"
import { router } from "expo-router"
import { Trash2 } from "lucide-react-native"
import { PressableScale } from "pressto"
import AppBottomSheet, { BottomSheetRef } from "@/components/bottom-sheet/appBottomSheet"
import SheetHeader from "@/components/bottom-sheet/sheetHeader"
import RecipeForm, { FORM_SNAP_POINTS } from "@/features/recipes/components/form/recipeForm"
import { deleteRecipe } from "@/features/recipes/recipeActions"
import { BORDER_RADIUS_FULL } from "@/theme/tokens"
import useThemes from "@/theme/useThemes"
import { Recipe } from "@/types/generated/models/recipe"

type Props = {
    sheetRef: RefObject<BottomSheetRef | null>
    recipe: Recipe
    onChanged: (recipe: Recipe) => void
}

export default function EditRecipeSheet({ sheetRef, recipe, onChanged }: Props) {
    const { vars } = useThemes()
    const [deleting, setDeleting] = useState(false)

    const close = () => sheetRef.current?.close()

    const remove = async () => {
        setDeleting(true)
        try {
            if (!(await deleteRecipe(recipe.id))) return
            close()
            router.replace("/recipes")
        } finally {
            setDeleting(false)
        }
    }

    const confirmDelete = () =>
        Alert.alert("Delete recipe?", "This action cannot be undone.", [
            { text: "Cancel", style: "cancel" },
            { text: "Delete", style: "destructive", onPress: remove },
        ])

    return (
        <AppBottomSheet ref={sheetRef} snapPoints={FORM_SNAP_POINTS}>
            <SheetHeader
                title="Edit recipe"
                right={
                    <PressableScale
                        enabled={!deleting}
                        onPress={confirmDelete}
                        hitSlop={6}
                        accessibilityRole="button"
                        accessibilityLabel="Delete recipe"
                        style={[styles.deleteButton, { backgroundColor: vars.dangerSoftColor }]}
                    >
                        {deleting ? (
                            <ActivityIndicator size="small" color={vars.dangerColor} />
                        ) : (
                            <Trash2 size={18} strokeWidth={2.3} color={vars.dangerColor} />
                        )}
                    </PressableScale>
                }
            />

            <RecipeForm
                recipe={recipe}
                onSaved={(saved) => {
                    onChanged(saved)
                    close()
                }}
            />
        </AppBottomSheet>
    )
}

const styles = StyleSheet.create({
    deleteButton: {
        width: 44,
        height: 44,
        borderRadius: BORDER_RADIUS_FULL,
        justifyContent: "center",
        alignItems: "center",
    },
})
