import { useState } from "react"
import { StyleSheet, View } from "react-native"
import { useLocalSearchParams } from "expo-router"
import KeyboardDock from "@/components/keyboardDock"
import { useDrawerSettled } from "@/hooks/useDrawerSettled"
import useThemes from "@/theme/useThemes"
import useOnlineRecipes, { NO_FILTER } from "@/features/online-recipes/hooks/useOnlineRecipes"
import { List } from "@/features/online-recipes/components/onlineRecipeList"
import StyleButton from "@/features/online-recipes/components/styleButton"
import OnlineRecipeSearchBar from "@/features/online-recipes/components/onlineRecipeSearchBar"
import OnlineRecipeFilters from "@/features/online-recipes/components/onlineRecipeFilters"
import { useShareWithAssistant } from "@/features/assistant/useAiContextStore"

export default function OnlineRecipes() {
    const { vars } = useThemes()
    const settled = useDrawerSettled()
    const { q, t } = useLocalSearchParams<{ q?: string; t?: string }>()
    const list = useOnlineRecipes(q, t)
    const [searchFocused, setSearchFocused] = useState(false)

    useShareWithAssistant("onlineRecipes", list.recipes)

    return (
        <View style={[styles.container, { backgroundColor: vars.backgroundColor }]}>
            <List
                loading={list.loadingMore}
                replacing={list.replacing}
                error={list.error}
                ready={settled}
                refreshing={list.refreshing}
                onEndReached={list.getNextPage}
                onRefresh={list.refresh}
                results={list.recipes}
                variant={list.style}
                onClearFilters={list.isFiltered ? () => list.setFilter(NO_FILTER) : undefined}
            />

            <KeyboardDock>
                <OnlineRecipeSearchBar
                    value={list.query}
                    onChange={list.setQuery}
                    loading={list.replacing}
                    focused={searchFocused}
                    onFocus={() => setSearchFocused(true)}
                    onBlur={() => setSearchFocused(false)}
                />

                <StyleButton value={list.style} setStyle={list.setStyle} collapsed={searchFocused} />

                <OnlineRecipeFilters
                    ready={settled}
                    filter={list.filter}
                    total={list.total}
                    onChange={list.setFilter}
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
