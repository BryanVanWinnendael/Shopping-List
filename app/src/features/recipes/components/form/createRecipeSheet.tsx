import { RefObject } from "react"
import AppBottomSheet, { BottomSheetRef } from "@/components/bottom-sheet/appBottomSheet"
import SheetHeader from "@/components/bottom-sheet/sheetHeader"
import RecipeForm, { FORM_SNAP_POINTS } from "@/features/recipes/components/form/recipeForm"

export default function CreateRecipeSheet({ sheetRef }: { sheetRef: RefObject<BottomSheetRef | null> }) {
    return (
        <AppBottomSheet ref={sheetRef} snapPoints={FORM_SNAP_POINTS}>
            <SheetHeader title="Create a recipe" />
            <RecipeForm onSaved={() => sheetRef.current?.close()} />
        </AppBottomSheet>
    )
}
