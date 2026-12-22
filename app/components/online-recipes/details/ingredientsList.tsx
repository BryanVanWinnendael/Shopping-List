import { memo, useCallback, useMemo, useState } from "react"
import { ActivityIndicator, StyleSheet, Text, View } from "react-native"
import { Check, Plus, ShoppingBasket } from "lucide-react-native"
import { PressableScale } from "pressto"
import Toast from "react-native-toast-message"
import { Card, DisplayText, RowDivider, TintBadge } from "@/components/ui"
import { useProductsList } from "@/hooks/products-list/useProductsList"
import useThemes from "@/hooks/themes/useThemes"
import { BORDER_RADIUS_FULL, DISPLAY_FONT, SPACING } from "@/lib/theme"
import { OnlineRecipeDetails } from "@/types/generated/models/online_recipe_details"

type Props = {
    recipe: OnlineRecipeDetails
}

type RowProps = {
    ingredient: string
    index: number
    added: boolean
    onAdd: (index: number) => void
}

const IngredientRow = memo(function IngredientRow({ ingredient, index, added, onAdd }: RowProps) {
    const { vars } = useThemes()

    return (
        <View style={styles.itemRow}>
            <Text style={[styles.itemText, { color: vars.textColor }]} numberOfLines={2}>
                {ingredient}
            </Text>

            <PressableScale
                enabled={!added}
                onPress={() => onAdd(index)}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={added ? `${ingredient} added` : `Add ${ingredient}`}
                style={[styles.itemButton, { backgroundColor: added ? vars.tints.mint : vars.accentSoftColor }]}
            >
                {added ? (
                    <Check size={14} strokeWidth={2.6} color={vars.dots.mint} />
                ) : (
                    <Plus size={14} strokeWidth={2.6} color={vars.accentColor} />
                )}
                <Text style={[styles.buttonText, { color: added ? vars.dots.mint : vars.accentColor }]}>
                    {added ? "Added" : "Add"}
                </Text>
            </PressableScale>
        </View>
    )
})

export default function IngredientsList({ recipe }: Props) {
    const { vars } = useThemes()
    const { actions } = useProductsList()

    const [added, setAdded] = useState<Set<number>>(new Set())
    const [loadingAll, setLoadingAll] = useState(false)

    const ingredients = recipe.ingredients ?? []
    const recipeRef = useMemo(() => ({ id: recipe.source, title: recipe.title }), [recipe.source, recipe.title])
    const allAdded = ingredients.length > 0 && added.size === ingredients.length

    const markAdded = (indexes: number[]) => setAdded((prev) => new Set([...prev, ...indexes]))

    const markRemoved = (index: number) =>
        setAdded((prev) => {
            const next = new Set(prev)
            next.delete(index)
            return next
        })

    const addOne = useCallback(
        async (index: number) => {
            const ingredient = ingredients[index]

            if (!ingredient || added.has(index)) return

            // Optimistic update, rolled back if adding fails.
            markAdded([index])

            try {
                await actions.createProduct(ingredient, null, null, null, recipeRef)
            } catch {
                markRemoved(index)
                Toast.show({ type: "error", text1: "Failed to add ingredient" })
            }
        },
        [actions, ingredients, added, recipeRef]
    )

    const addAll = useCallback(async () => {
        if (loadingAll) return

        const pending = ingredients.map((_, index) => index).filter((index) => !added.has(index))

        if (!pending.length) return

        setLoadingAll(true)

        // allSettled, so one failure doesn't hide the ones that did succeed.
        const results = await Promise.allSettled(
            pending.map((index) => actions.createProduct(ingredients[index], null, null, null, recipeRef))
        )
        const succeeded = pending.filter((_, n) => results[n].status === "fulfilled")

        markAdded(succeeded)
        setLoadingAll(false)

        if (succeeded.length === pending.length) {
            Toast.show({ type: "success", text1: "Ingredients added successfully!" })
        } else {
            Toast.show({ type: "error", text1: "Some ingredients couldn't be added" })
        }
    }, [actions, ingredients, added, loadingAll, recipeRef])

    return (
        <Card style={styles.container}>
            <View style={styles.header}>
                <View style={styles.titleContainer}>
                    <TintBadge Icon={ShoppingBasket} tint="mint" size={40} />

                    <View style={styles.textBlock}>
                        <DisplayText style={styles.title}>Ingredients</DisplayText>
                        <Text style={[styles.subtitle, { color: vars.secondaryTextColor }]}>
                            Add them to your shopping list
                        </Text>
                    </View>
                </View>

                <PressableScale
                    onPress={addAll}
                    enabled={!allAdded && !loadingAll}
                    accessibilityRole="button"
                    accessibilityLabel="Add all ingredients"
                    style={[
                        styles.addAllButton,
                        {
                            backgroundColor: allAdded ? vars.tints.mint : vars.accentColor,
                            opacity: loadingAll ? 0.6 : 1,
                        },
                    ]}
                >
                    {loadingAll ? (
                        <ActivityIndicator size="small" color={vars.onAccentColor} />
                    ) : (
                        <>
                            {allAdded && <Check size={15} strokeWidth={2.6} color={vars.dots.mint} />}
                            <Text
                                style={[styles.addAllText, { color: allAdded ? vars.dots.mint : vars.onAccentColor }]}
                            >
                                {allAdded ? "Added" : "Add all"}
                            </Text>
                        </>
                    )}
                </PressableScale>
            </View>

            <View>
                {ingredients.map((ingredient, index) => (
                    <View key={`${ingredient}-${index}`}>
                        {index > 0 && <RowDivider />}
                        <IngredientRow ingredient={ingredient} index={index} added={added.has(index)} onAdd={addOne} />
                    </View>
                ))}
            </View>
        </Card>
    )
}

const styles = StyleSheet.create({
    container: {
        paddingBottom: SPACING.s,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: SPACING.s,
    },
    titleContainer: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        paddingRight: 10,
    },
    textBlock: {
        flex: 1,
    },
    title: {
        fontSize: 20,
        letterSpacing: -0.2,
    },
    subtitle: {
        marginTop: 2,
        fontSize: 13,
    },
    addAllButton: {
        minHeight: 36,
        paddingHorizontal: 14,
        borderRadius: BORDER_RADIUS_FULL,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 5,
    },
    addAllText: {
        fontFamily: DISPLAY_FONT,
        fontSize: 14,
        fontWeight: "700",
    },
    itemRow: {
        minHeight: 54,
        paddingVertical: 10,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: SPACING.m,
    },
    itemText: {
        flex: 1,
        fontSize: 16,
        lineHeight: 21,
    },
    itemButton: {
        minHeight: 32,
        paddingHorizontal: 12,
        borderRadius: BORDER_RADIUS_FULL,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 4,
    },
    buttonText: {
        fontFamily: DISPLAY_FONT,
        fontSize: 13,
        fontWeight: "700",
    },
})
