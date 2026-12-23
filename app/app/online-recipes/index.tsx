import { useEffect, useState } from "react"
import { StyleSheet, View } from "react-native"
import { useLocalSearchParams } from "expo-router"
import KeyboardDock from "@/components/native/keyboardDock"
import useThemes from "@/hooks/themes/useThemes"
import useOnlineRecipes from "@/hooks/recipes/useOnlineRecipes"
import { List } from "@/components/online-recipes/list"
import StyleButton from "@/components/online-recipes/styleButton"
import SearchBar from "@/components/online-recipes/searchBar"
import OnlineRecipeFilters from "@/components/online-recipes/onlineRecipeFilters"
import { useAiContextStore } from "@/stores/useAiContextStore"

export default function OnlineRecipes() {
    const { vars } = useThemes()
    const { q, t } = useLocalSearchParams<{ q?: string; t?: string }>()
    const { actions, states } = useOnlineRecipes(q, t)
    const setOnlineRecipes = useAiContextStore((state) => state.setOnlineRecipes)

    useEffect(() => {
        setOnlineRecipes(states.recipes)
    }, [states.recipes, setOnlineRecipes])

    const [searchFocused, setSearchFocused] = useState(false)

    return (
        <View style={[styles.container, { backgroundColor: vars.backgroundColor }]}>
            <List
                loading={states.loading}
                refreshing={states.refreshing}
                onEndReached={actions.getNextPage}
                onRefresh={actions.refresh}
                results={states.recipes}
                variant={states.style}
                searching={states.isSearching}
                noMatches={states.totalRecipes === 0}
                onClearFilters={states.filtered ? actions.clearFilters : undefined}
            />

            <KeyboardDock>
                <SearchBar
                    value={states.query}
                    onChange={actions.updateQuery}
                    focused={searchFocused}
                    onFocus={() => setSearchFocused(true)}
                    onBlur={() => setSearchFocused(false)}
                />

                <StyleButton value={states.style} setStyle={actions.setStyle} collapsed={searchFocused} />

                <OnlineRecipeFilters filter={states.filter} total={states.totalRecipes} onChange={actions.setFilters} />
            </KeyboardDock>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
})
