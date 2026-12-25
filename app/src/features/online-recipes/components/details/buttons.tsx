import { StyleSheet, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import BackButton from "@/components/backButton"
import AddToRecipesButton from "@/features/online-recipes/components/details/addToRecipesButton"
import ViewLaterButton from "@/features/online-recipes/components/details/viewLaterButton"
import { SPACING } from "@/theme/tokens"
import { OnlineRecipeDetails } from "@/types/generated/models/online_recipe_details"

type Props = {
    recipe: OnlineRecipeDetails | null
}

export default function Buttons({ recipe }: Props) {
    const insets = useSafeAreaInsets()

    return (
        <View pointerEvents="box-none" style={[styles.topBar, { top: insets.top + 8 }]}>
            <BackButton />

            {recipe && (
                <View style={styles.actions}>
                    <ViewLaterButton recipe={recipe} />
                    <AddToRecipesButton recipe={recipe} />
                </View>
            )}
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
