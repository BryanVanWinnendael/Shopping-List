import { memo } from "react"
import { ScrollView, StyleSheet, Text, View } from "react-native"
import { Image } from "expo-image"
import { PressableScale } from "pressto"
import * as Haptics from "expo-haptics"
import { ChefHat, Search } from "lucide-react-native"
import { DisplayText } from "@/components/ui"
import useThemes from "@/theme/useThemes"
import { BORDER_RADIUS_L, BORDER_RADIUS_M, SPACING } from "@/theme/tokens"
import { ChatCard } from "@/features/assistant/actions"
import { CardActionRunner, openArgs } from "@/features/assistant/components/cardActions"

const TILE_WIDTH = 156

// ---------------------------------------------------------------------------

/** A few recipes side by side; tap one to open it. Ends with "Search more" for online results. */
const RecipeRow = memo(function RecipeRow({
    recipes,
    query,
    onAction,
}: {
    recipes: Extract<ChatCard, { kind: "recipes" }>["recipes"]
    query?: string
    onAction: CardActionRunner
}) {
    const { vars } = useThemes()

    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.row}
            // Cards sit flush with the bubbles but scroll to the sheet's edge.
            style={styles.rowScroller}
        >
            {recipes.map((recipe, index) => {
                const open = openArgs(recipe)
                return (
                    <PressableScale
                        key={`${recipe.url ?? recipe.recipeId ?? index}`}
                        onPress={() => open && onAction("open_screen", open)}
                        enabled={!!open}
                        accessibilityRole="button"
                        accessibilityLabel={`Open ${recipe.title}`}
                        style={[styles.tile, { backgroundColor: vars.surfaceColor }, vars.cardShadow]}
                    >
                        {recipe.image ? (
                            <Image source={recipe.image} style={styles.tileImage} contentFit="cover" transition={250} />
                        ) : (
                            <View style={[styles.tileImage, styles.heroEmpty, { backgroundColor: vars.tints.peach }]}>
                                <ChefHat size={28} color={vars.dots.peach} strokeWidth={1.8} />
                            </View>
                        )}
                        <DisplayText numberOfLines={2} style={styles.tileTitle}>
                            {recipe.title}
                        </DisplayText>
                    </PressableScale>
                )
            })}

            {!!query && (
                <PressableScale
                    onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
                        onAction("open_screen", { screen: "online-recipes", query })
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Search more recipes for ${query} on the online recipes page`}
                    style={[styles.tile, styles.moreTile, { backgroundColor: vars.accentSoftColor }]}
                >
                    <View style={[styles.moreIcon, { backgroundColor: vars.accentColor }]}>
                        <Search size={22} color={vars.onAccentColor} strokeWidth={2.4} />
                    </View>
                    <DisplayText style={[styles.moreTitle, { color: vars.accentColor }]}>Search more</DisplayText>
                    <Text numberOfLines={2} style={[styles.moreQuery, { color: vars.secondaryTextColor }]}>
                        "{query}"
                    </Text>
                </PressableScale>
            )}
        </ScrollView>
    )
})

export default RecipeRow

const styles = StyleSheet.create({
    heroEmpty: {
        alignItems: "center",
        justifyContent: "center",
    },
    rowScroller: {
        marginHorizontal: -16,
    },
    row: {
        gap: SPACING.m,
        paddingHorizontal: 16,
        paddingVertical: SPACING.xs,
    },
    tile: {
        width: TILE_WIDTH,
        borderRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
        padding: 6,
    },
    tileImage: {
        width: "100%",
        height: 110,
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
    },
    moreTile: {
        alignItems: "center",
        justifyContent: "center",
        gap: SPACING.s,
        paddingHorizontal: SPACING.m,
    },
    moreIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: "center",
        justifyContent: "center",
    },
    moreTitle: {
        fontSize: 15,
        fontWeight: "700",
    },
    moreQuery: {
        fontSize: 13,
        textAlign: "center",
    },
    tileTitle: {
        fontSize: 15,
        lineHeight: 19,
        fontWeight: "700",
        paddingHorizontal: 6,
        paddingTop: SPACING.s,
        paddingBottom: 6,
        minHeight: 38 + SPACING.s + 6,
    },
})
