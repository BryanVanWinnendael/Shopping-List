import { StyleSheet } from "react-native"
import Animated, { FadeIn } from "react-native-reanimated"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import FadeInView from "@/components/fadeInView"
import BackButton from "@/components/backButton"
import AddToRecipesButton from "@/features/online-recipes/components/details/addToRecipesButton"
import ViewLaterButton from "@/features/online-recipes/components/details/viewLaterButton"
import { MOTION, SPACING } from "@/theme/tokens"
import { OnlineRecipeDetails } from "@/types/generated/models/online_recipe_details"

type Props = {
    recipe: OnlineRecipeDetails | null
    /** They fade in once the photo is there; they already work before that. */
    visible: boolean
    /** Runs right before going back. */
    onLeave: () => void
}

export default function Buttons({ recipe, visible, onLeave }: Props) {
    const insets = useSafeAreaInsets()

    return (
        <FadeInView visible={visible} style={[styles.topBar, { top: insets.top + 8 }]}>
            <BackButton onLeave={onLeave} />

            {recipe && (
                <Animated.View entering={FadeIn.duration(MOTION.enter)} style={styles.actions}>
                    <ViewLaterButton recipe={recipe} />
                    <AddToRecipesButton recipe={recipe} />
                </Animated.View>
            )}
        </FadeInView>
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
