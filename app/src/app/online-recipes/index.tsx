import { useState } from "react"
import { StyleSheet, View } from "react-native"
import { useLocalSearchParams } from "expo-router"
import KeyboardDock from "@/components/keyboardDock"
import { useDrawerSettled } from "@/hooks/useDrawerSettled"
import useThemes from "@/theme/useThemes"
import useOnlineRecipes from "@/features/online-recipes/hooks/useOnlineRecipes"
import { List } from "@/features/online-recipes/components/onlineRecipeList"
import StyleButton from "@/features/online-recipes/components/styleButton"
import OnlineRecipeSearchBar from "@/features/online-recipes/components/onlineRecipeSearchBar"
import OnlineRecipeFilters from "@/features/online-recipes/components/onlineRecipeFilters"
import { useShareWithAssistant } from "@/features/assistant/useAiContextStore"

export default function OnlineRecipes() {
    const { vars } = useThemes()
    const settled = useDrawerSettled()
    const { q, t } = useLocalSearchParams<{ q?: string; t?: string }>()
    const { actions, states } = useOnlineRecipes(q, t)
    const [searchFocused, setSearchFocused] = useState(false)

    useShareWithAssistant("onlineRecipes", states.recipes)

    return (
        <View style={[styles.container, { backgroundColor: vars.backgroundColor }]}>
            <List
                loading={states.loading}
                ready={settled}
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
                <OnlineRecipeSearchBar
                    value={states.query}
                    onChange={actions.updateQuery}
                    focused={searchFocused}
                    onFocus={() => setSearchFocused(true)}
                    onBlur={() => setSearchFocused(false)}
                />

                <StyleButton value={states.style} setStyle={actions.setStyle} collapsed={searchFocused} />

                <OnlineRecipeFilters
                    ready={settled}
                    filter={states.filter}
                    total={states.totalRecipes}
                    onChange={actions.setFilters}
                />
            </KeyboardDock>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
})
