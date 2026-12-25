import { useLocalSearchParams } from "expo-router"
import { useBottomSheet } from "@/components/bottom-sheet/useBottomSheet"
import { useShareWithAssistant } from "@/features/assistant/useAiContextStore"
import DetailsScreen from "@/features/recipes/components/details/detailsScreen"
import InstructionsSheet from "@/features/recipes/components/details/instructionsSheet"
import { useRecipeDetails } from "@/features/recipes/hooks/useRecipeDetails"
import { useResetStackOnLeave } from "@/hooks/useResetStackOnLeave"

export default function RecipeDetailsScreen() {
    const { id } = useLocalSearchParams<{ id: string }>()
    const { recipe, setRecipe, error, loadRecipe } = useRecipeDetails(id)
    const { sheetRef, open } = useBottomSheet()

    useResetStackOnLeave()
    useShareWithAssistant("recipe", recipe)

    return (
        <>
            <DetailsScreen
                id={id}
                recipe={recipe}
                setRecipe={setRecipe}
                error={error}
                onRetry={loadRecipe}
                openInstructions={open}
            />
            <InstructionsSheet sheetRef={sheetRef} instructions={recipe?.instructions ?? []} />
        </>
    )
}
