import { ActivityIndicator, Alert, StyleSheet, View } from "react-native"
import { RefObject } from "react"
import { PressableScale } from "pressto"
import { Trash2 } from "lucide-react-native"

import EditRecipeForm from "@/components/recipes/update/form"
import SheetHeader from "@/components/recipes/sheetHeader"
import useThemes from "@/hooks/themes/useThemes"
import AppBottomSheet, { BottomSheetRef } from "@/components/native/bottom-sheet/appBottomSheet"
import { Recipe } from "@/types/generated/models/recipe"
import { BORDER_RADIUS_FULL } from "@/lib/theme"

type Props = {
    recipe: Recipe
    bottomSheetRef: RefObject<BottomSheetRef | null>
    close: () => void
    deleteRecipe: () => void
    updateRecipeDetails: (recipe: Recipe) => void
    deleteLoading: boolean
}

export default function BottomSheet({
    recipe,
    bottomSheetRef,
    close,
    deleteRecipe,
    updateRecipeDetails,
    deleteLoading,
}: Props) {
    const { vars } = useThemes()

    const confirmDelete = () => {
        Alert.alert("Delete recipe?", "This action cannot be undone.", [
            {
                text: "Cancel",
                style: "cancel",
            },
            {
                text: "Delete",
                style: "destructive",
                onPress: deleteRecipe,
            },
        ])
    }

    return (
        <AppBottomSheet
            ref={bottomSheetRef}
            index={-1}
            snapPoints={["55%", "75%", "100%"]}
            enablePanDownToClose
            onClose={close}
            backgroundMode="adaptive"
            backgroundColor={vars.backgroundColor}
        >
            <View style={styles.container}>
                <SheetHeader
                    title="Edit recipe"
                    right={
                        <PressableScale
                            enabled={!deleteLoading}
                            onPress={confirmDelete}
                            hitSlop={6}
                            accessibilityRole="button"
                            accessibilityLabel="Delete recipe"
                            style={[styles.deleteButton, { backgroundColor: vars.dangerSoftColor }]}
                        >
                            {deleteLoading ? (
                                <ActivityIndicator size="small" color={vars.dangerColor} />
                            ) : (
                                <Trash2 size={18} strokeWidth={2.3} color={vars.dangerColor} />
                            )}
                        </PressableScale>
                    }
                />

                <EditRecipeForm recipe={recipe} close={close} updateRecipeDetails={updateRecipeDetails} />
            </View>
        </AppBottomSheet>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    deleteButton: {
        width: 44,
        height: 44,
        borderRadius: BORDER_RADIUS_FULL,
        justifyContent: "center",
        alignItems: "center",
    },
})
