import { useCallback } from "react"
import { StyleSheet } from "react-native"
import { useLocalSearchParams } from "expo-router"
import { PressableScale } from "pressto"
import { Pin, PinOff } from "lucide-react-native"
import useThemes from "@/theme/useThemes"
import LiquidGlassView from "@/components/liquidGlassView"
import { useViewLaterStore } from "@/features/online-recipes/useViewLaterStore"
import { BORDER_RADIUS_FULL } from "@/theme/tokens"
import { OnlineRecipeDetails } from "@/types/generated/models/online_recipe_details"

type Props = {
    recipe: OnlineRecipeDetails
}

// Same shape as RoundButton (surface tone); kept custom for the selected/disabled state.
const BUTTON_SIZE = 44
const ICON_SIZE = 19

export default function ViewLaterButton({ recipe }: Props) {
    const { vars } = useThemes()
    const { url } = useLocalSearchParams()
    const { recipes: viewLater, toggleViewLater } = useViewLaterStore()

    const recipeUrl = typeof url === "string" ? url : ""
    const isPinned = !!recipeUrl && viewLater.some((item) => item.url === recipeUrl)

    const toggle = useCallback(async () => {
        if (!recipeUrl) return

        await toggleViewLater({
            title: recipe.title,
            url: recipeUrl,
            image: recipe.image,
        })
    }, [recipeUrl, recipe.title, recipe.image, toggleViewLater])

    return (
        <PressableScale
            enabled={!!recipeUrl}
            onPress={toggle}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={isPinned ? "Remove from view later" : "Save for later"}
            accessibilityState={{ selected: isPinned, disabled: !recipeUrl }}
        >
            {/* Glass while unpinned; the solid sky field marks it as saved. */}
            <LiquidGlassView style={styles.button} tintColor={isPinned ? vars.tints.sky : undefined}>
                {isPinned ? (
                    <PinOff size={ICON_SIZE} strokeWidth={2.3} color={vars.dots.sky} />
                ) : (
                    <Pin size={ICON_SIZE} strokeWidth={2.3} color={vars.textColor} />
                )}
            </LiquidGlassView>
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
