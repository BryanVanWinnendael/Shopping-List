import { useLocalSearchParams } from "expo-router"
import { useBottomSheet } from "@/components/bottom-sheet/useBottomSheet"
import { useShareWithAssistant } from "@/features/assistant/useAiContextStore"
import DetailsScreen from "@/features/online-recipes/components/details/detailsScreen"
import { useOnlineRecipeDetails } from "@/features/online-recipes/hooks/useOnlineRecipeDetails"
import InstructionsSheet from "@/features/recipes/components/details/instructionsSheet"
import { useResetStackOnLeave } from "@/hooks/useResetStackOnLeave"

export default function OnlineRecipeDetailsScreen() {
    const { url } = useLocalSearchParams<{ url?: string }>()
    const { recipe, error, loadRecipe } = useOnlineRecipeDetails(url)
    const { sheetRef, open } = useBottomSheet()

    useResetStackOnLeave()
    useShareWithAssistant("onlineRecipe", recipe)

    return (
        <>
            <DetailsScreen url={url} recipe={recipe} error={error} onRetry={loadRecipe} openInstructions={open} />
            <InstructionsSheet sheetRef={sheetRef} instructions={recipe?.instructions ?? []} />
        </>
    )
}
