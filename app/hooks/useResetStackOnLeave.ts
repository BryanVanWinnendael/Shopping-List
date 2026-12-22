import { useEffect } from "react"
import { useNavigation } from "expo-router"

/**
 * For a details screen inside a section's stack (recipes, online recipes).
 *
 * Opened from elsewhere (e.g. the assistant), the details screen is the only
 * screen in its section: back correctly returns to where the user came from,
 * but the section would stay stuck on that details screen, so its list was
 * unreachable. When the user leaves such a lone details screen, swap it for
 * the section's list in the background.
 */
export function useResetStackOnLeave() {
    const navigation = useNavigation()

    useEffect(
        () =>
            navigation.addListener("blur", () => {
                const routes = navigation.getState()?.routes
                if (routes?.length === 1 && routes[0].name !== "index") {
                    // Plain REPLACE action (StackActions.replace): swaps this screen for the list.
                    navigation.dispatch({ type: "REPLACE", payload: { name: "index" } })
                }
            }),
        [navigation]
    )
}
