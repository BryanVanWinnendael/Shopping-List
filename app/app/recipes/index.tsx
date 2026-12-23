import { StyleSheet, View } from "react-native"
import List from "@/components/recipes/list/list"
import RecipesFilterBottomSheetButton from "@/components/recipes/filter/bottomSheetButton"
import AddRecipeBottomSheet from "@/components/recipes/create/bottomSheet"
import { useCreateRecipeForm } from "@/hooks/recipes/useCreateRecipeForm"
import useRecipesCountries from "@/hooks/recipes/useRecipesCountries"
import { BottomSheetRef } from "@/components/native/bottom-sheet/appBottomSheet"
import RecipesFilterBottomSheet from "@/components/recipes/filter/bottomSheet"
import AddRecipeBottomSheetButton from "@/components/recipes/create/bottomSheetButton"
import KeyboardDock from "@/components/native/keyboardDock"
import useThemes from "@/hooks/themes/useThemes"
import { useRecipeList } from "@/hooks/recipes/useRecipeList"
import { SearchBar } from "@/components/recipes/list/searchBar"
import { useRef, useState } from "react"
import { SPACING } from "@/lib/theme"

export default function Recipes() {
    const { vars } = useThemes()

    const { refs: formRefs, actions: formActions } = useCreateRecipeForm()
    const filterSheetRef = useRef<BottomSheetRef>(null)
    const { countries, fetchCountries } = useRecipesCountries()
    const { actions: recipesListActions, states: recipesListStates } = useRecipeList()

    const [filterExpanded, setFilterExpanded] = useState(false)

    const openFilters = () => {
        void fetchCountries()
        filterSheetRef.current?.expand()
    }

    return (
        <View style={[styles.container, { backgroundColor: vars.backgroundColor }]}>
            <List
                toggleFavorite={recipesListActions.toggleFavorite}
                loading={recipesListStates.loading}
                refreshing={recipesListStates.refreshing}
                refresh={recipesListActions.refresh}
                sections={recipesListStates.sections}
                getNextPage={recipesListActions.getNextPage}
                query={recipesListStates.query}
            />

            <KeyboardDock>
                <SearchBar
                    value={recipesListStates.query}
                    updateQuery={recipesListActions.updateQuery}
                    filterExpanded={filterExpanded}
                    onSearchPress={() => setFilterExpanded(false)}
                />
                <RecipesFilterBottomSheetButton
                    onPress={openFilters}
                    onExpandedChange={setFilterExpanded}
                    setExpanded={setFilterExpanded}
                    expanded={filterExpanded}
                />
                <AddRecipeBottomSheetButton onPress={formActions.open} />
            </KeyboardDock>

            <RecipesFilterBottomSheet sheetRef={filterSheetRef} countries={countries} />

            <AddRecipeBottomSheet sheetRef={formRefs.bottomSheetRef} onClose={formActions.close} />
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: SPACING.l,
    },
})
