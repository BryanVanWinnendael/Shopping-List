import { StyleSheet, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import BackButton from "@/components/backButton"
import FavoriteButton from "@/features/recipes/components/details/favoriteButton"
import { Pencil } from "lucide-react-native"
import { RoundButton } from "@/components/ui"
import { Recipe } from "@/types/generated/models/recipe"
import { SPACING } from "@/theme/tokens"

type Props = {
    recipe: Recipe | null
    openEditor: () => void
}

export default function Buttons({ recipe, openEditor }: Props) {
    const user = useSettingsStore((state) => state.user)
    const insets = useSafeAreaInsets()

    const canEdit = !!recipe && recipe.user === user

    return (
        <View pointerEvents="box-none" style={[styles.topBar, { top: insets.top + 8 }]}>
            <BackButton />

            <View style={styles.actions}>
                {recipe && <FavoriteButton recipe={recipe} />}

                {canEdit && <RoundButton Icon={Pencil} label="Edit recipe" tone="surface" onPress={openEditor} />}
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
