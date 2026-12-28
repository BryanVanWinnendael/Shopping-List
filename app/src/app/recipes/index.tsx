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
    const list = useRecipeList()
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
                loading={list.loadingMore}
                replacing={list.replacing}
                error={list.error}
                ready={settled}
                refreshing={list.refreshing}
                refresh={list.refresh}
                sections={list.sections}
                getNextPage={list.getNextPage}
                query={list.query}
            />

            <KeyboardDock>
                <RecipeSearchBar
                    value={list.query}
                    onChange={list.setQuery}
                    loading={list.replacing}
                    collapsed={filterExpanded}
                    onExpand={() => setFilterExpanded(false)}
                />
                <RecipeFilterButton onPress={openFilters} expanded={filterExpanded} setExpanded={setFilterExpanded} />
                <FloatingButton Icon={Plus} label="Create a recipe" tone="accent" onPress={createSheet.open} />
            </KeyboardDock>

            {settled && (
                <>
                    <RecipeFilterSheet sheetRef={filterSheet.sheetRef} countries={countries} total={list.total} />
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
