import { StyleSheet, View } from "react-native"
import { SPACING } from "@/theme/tokens"
import { ChatCard } from "@/features/assistant/actions"
import { CardActionRunner } from "@/features/assistant/components/cardActions"
import { RecipeCard } from "@/features/assistant/components/recipeCards"
import RecipeRow from "@/features/assistant/components/recipeRow"

export default function ChatCards({ cards, onAction }: { cards: ChatCard[]; onAction: CardActionRunner }) {
    return (
        <View style={styles.cards}>
            {cards.map((card, index) =>
                card.kind === "recipe" ? (
                    <RecipeCard key={index} recipe={card.recipe} onAction={onAction} />
                ) : (
                    <RecipeRow key={index} recipes={card.recipes} query={card.query} onAction={onAction} />
                )
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    cards: {
        gap: SPACING.m,
        marginTop: SPACING.s,
    },
})
