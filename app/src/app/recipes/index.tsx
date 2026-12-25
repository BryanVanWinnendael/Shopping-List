import { useState } from "react"
import { StyleSheet, View } from "react-native"
import { Plus } from "lucide-react-native"
import { useBottomSheet } from "@/components/bottom-sheet/useBottomSheet"
import FloatingButton from "@/components/floatingButton"
import KeyboardDock from "@/components/keyboardDock"
import RecipeFilterButton from "@/features/recipes/components/filter/recipeFilterButton"
import RecipeFilterSheet from "@/features/recipes/components/filter/recipeFilterSheet"
import CreateRecipeSheet from "@/features/recipes/components/form/createRecipeSheet"
import RecipeList from "@/features/recipes/components/recipeList"
import RecipeSearchBar from "@/features/recipes/components/recipeSearchBar"
import { useRecipeList } from "@/features/recipes/hooks/useRecipeList"
import useRecipesCountries from "@/features/recipes/hooks/useRecipesCountries"
import { useDrawerSettled } from "@/hooks/useDrawerSettled"
import { SPACING } from "@/theme/tokens"
import useThemes from "@/theme/useThemes"

export default function RecipesScreen() {
    const { vars } = useThemes()
    const { states, actions } = useRecipeList()
    const { countries, fetchCountries } = useRecipesCountries()

    const settled = useDrawerSettled()
    const createSheet = useBottomSheet()
    const filterSheet = useBottomSheet()
    const [filterExpanded, setFilterExpanded] = useState(false)

    const openFilters = () => {
        void fetchCountries()
        filterSheet.open()
    }

    return (
        <View style={[styles.container, { backgroundColor: vars.backgroundColor }]}>
            <RecipeList
                loading={states.loading}
                replacing={states.replacing}
                error={states.error}
                ready={settled}
                refreshing={states.refreshing}
                refresh={actions.refresh}
                sections={states.sections}
                getNextPage={actions.getNextPage}
                query={states.query}
            />

            <KeyboardDock>
                <RecipeSearchBar
                    value={states.query}
                    onChange={actions.updateQuery}
                    loading={states.replacing}
                    collapsed={filterExpanded}
                    onExpand={() => setFilterExpanded(false)}
                />
                <RecipeFilterButton onPress={openFilters} expanded={filterExpanded} setExpanded={setFilterExpanded} />
                <FloatingButton Icon={Plus} label="Create a recipe" tone="accent" onPress={createSheet.open} />
            </KeyboardDock>

            {settled && (
                <>
                    <RecipeFilterSheet sheetRef={filterSheet.sheetRef} countries={countries} />
                    <CreateRecipeSheet sheetRef={createSheet.sheetRef} />
                </>
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: SPACING.l,
    },
})
