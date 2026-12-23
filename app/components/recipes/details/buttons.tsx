import { StyleSheet, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { useSettingsStore } from "@/stores/useSettingsStore"
import BackButton from "@/components/recipes/details/backButton"
import FavoriteButton from "@/components/recipes/details/favoriteButton"
import BottomSheetButton from "@/components/recipes/update/bottomSheetButton"
import { Recipe } from "@/types/generated/models/recipe"
import { SPACING } from "@/lib/theme"

type Props = {
    recipe: Recipe
    open: () => void
}

export default function Buttons({ recipe, open }: Props) {
    const { user } = useSettingsStore()
    const insets = useSafeAreaInsets()

    const canEdit = recipe.user === user

    return (
        <View pointerEvents="box-none" style={[styles.topBar, { top: insets.top + 8 }]}>
            <BackButton />

            <View style={styles.actions}>
                {recipe.title && <FavoriteButton recipe={recipe} />}

                {canEdit && <BottomSheetButton open={open} />}
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    topBar: {
        position: "absolute",
        left: SPACING.l,
        right: SPACING.l,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        zIndex: 10,
    },
    actions: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    },
})
