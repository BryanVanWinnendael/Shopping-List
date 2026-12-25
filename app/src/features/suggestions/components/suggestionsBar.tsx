import { ScrollView, StyleSheet } from "react-native"
import Animated, { FadeIn, FadeOut } from "react-native-reanimated"
import SuggestionPill, { SUGGESTION_PILL_HEIGHT } from "@/features/suggestions/components/suggestionPill"
import { useAddSuggestion, useSuggestions } from "@/features/suggestions/useSuggestions"
import { useProductsListStore } from "@/features/shopping-list/useProductsListStore"
import { DOCK_SIDE, MOTION, SPACING } from "@/theme/tokens"

/** The room the list keeps free for the pills. */
export const SUGGESTIONS_BAR_HEIGHT = SUGGESTION_PILL_HEIGHT + SPACING.s

type Props = {
    /** What is typed in the input below. */
    query: string
    onAdd: () => void
}

/** Pills above the input. An empty list shows them itself, until the user types. */
export default function SuggestionsBar({ query, onAdd }: Props) {
    const isListEmpty = useProductsListStore((state) => !state.products || !Object.keys(state.products).length)
    const suggestions = useSuggestions(query)
    const addSuggestion = useAddSuggestion(query)

    if (!suggestions.length || (isListEmpty && !query.trim())) return null

    return (
        <Animated.View entering={FadeIn.duration(MOTION.enter)} exiting={FadeOut.duration(MOTION.press)}>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                // A tap adds the product and keeps the keyboard open.
                keyboardShouldPersistTaps="handled"
                style={styles.scroll}
                contentContainerStyle={styles.content}
            >
                {suggestions.map((suggestion) => (
                    <SuggestionPill
                        key={suggestion.product}
                        suggestion={suggestion}
                        onPress={(picked) => {
                            addSuggestion(picked)
                            onAdd()
                        }}
                        floating
                    />
                ))}
            </ScrollView>
        </Animated.View>
    )
}

const styles = StyleSheet.create({
    // The shadows of the pills reach past the row.
    scroll: {
        overflow: "visible",
    },
    content: {
        gap: SPACING.s,
        paddingHorizontal: DOCK_SIDE,
        paddingBottom: SPACING.s,
    },
})
