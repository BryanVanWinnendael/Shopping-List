import { Fragment, useCallback, useMemo, useState } from "react"
import { ActivityIndicator, StyleSheet, Text, View } from "react-native"
import { Check, Plus, ShoppingBasket } from "lucide-react-native"
import { PressableScale } from "pressto"
import { useProductsList } from "@/hooks/products-list/useProductsList"
import useThemes from "@/hooks/themes/useThemes"
import CustomImage from "@/components/customImage"
import Toast from "react-native-toast-message"
import { Recipe } from "@/types/generated/models/recipe"
import { Card, DisplayText, RowDivider, TintBadge } from "@/components/ui"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_S, DISPLAY_FONT, SPACING } from "@/lib/theme"

type Props = {
    recipe: Recipe
}

const CARD_PADDING = 18
const THUMB_SIZE = 40

export default function IngredientsList({ recipe }: Props) {
    const { vars } = useThemes()
    const { actions } = useProductsList()

    const [selected, setSelected] = useState<number[]>([])
    const [loadingAll, setLoadingAll] = useState(false)

    const selectedSet = useMemo(() => new Set(selected), [selected])
    const ingredients = recipe?.ingredients ?? []
    // Only public recipes get their own block in the shopping list; private recipe items land in the normal list
    const recipeRef = useMemo(
        () => (recipe?.public ? { id: recipe.id, title: recipe.title } : null),
        [recipe?.id, recipe?.title, recipe?.public]
    )

    const allAdded = ingredients.length > 0 && selected.length === ingredients.length

    const addSelectedItem = useCallback(
        async (index: number) => {
            if (selectedSet.has(index)) return

            const ingredient = ingredients[index]
            if (!ingredient) return

            try {
                await actions.createProduct(ingredient.product, ingredient.url, null, null, recipeRef)

                setSelected((prev) => (prev.includes(index) ? prev : [...prev, index]))
            } catch (e) {
                console.log(e)
            }
        },
        [actions, ingredients, selectedSet, recipeRef]
    )

    const addAll = useCallback(async () => {
        if (!ingredients.length || loadingAll) return

        Toast.show({
            type: "success",
            text1: "Adding all ingredients...",
        })

        setLoadingAll(true)

        try {
            const missingIndexes = ingredients.map((_, index) => index).filter((index) => !selectedSet.has(index))

            await Promise.all(
                missingIndexes.map(async (index) => {
                    const ingredient = ingredients[index]

                    await actions.createProduct(ingredient.product, ingredient.url, null, null, recipeRef)
                })
            )

            setSelected((prev) => {
                const merged = new Set(prev)
                missingIndexes.forEach((index) => merged.add(index))
                return Array.from(merged)
            })
        } finally {
            setLoadingAll(false)

            Toast.show({
                type: "success",
                text1: "Ingredients added successfully!",
            })
        }
    }, [actions, ingredients, loadingAll, selectedSet, recipeRef])

    return (
        <Card style={styles.card}>
            {/* Header */}
            <View style={styles.header}>
                <TintBadge Icon={ShoppingBasket} tint="mint" size={40} />

                <View style={styles.textBlock}>
                    <DisplayText style={styles.title}>Ingredients</DisplayText>

                    <Text style={[styles.subtitle, { color: vars.secondaryTextColor }]}>
                        Add them to your shopping list
                    </Text>
                </View>

                <PressableScale
                    onPress={addAll}
                    enabled={!allAdded && !loadingAll}
                    accessibilityRole="button"
                    accessibilityLabel={allAdded ? "All ingredients added" : "Add all ingredients"}
                    style={[
                        styles.pill,
                        styles.addAllPill,
                        {
                            backgroundColor: allAdded ? vars.tints.mint : vars.accentColor,
                            opacity: loadingAll ? 0.6 : 1,
                        },
                    ]}
                >
                    {loadingAll ? (
                        <ActivityIndicator size="small" color={vars.onAccentColor} />
                    ) : allAdded ? (
                        <>
                            <Check size={15} strokeWidth={2.8} color={vars.dots.mint} />
                            <Text style={[styles.pillText, { color: vars.textColor }]}>Added</Text>
                        </>
                    ) : (
                        <Text style={[styles.pillText, { color: vars.onAccentColor }]}>Add all</Text>
                    )}
                </PressableScale>
            </View>

            {/* Ingredients, grouped in one card with inset hairlines */}
            <View style={styles.list}>
                {ingredients.map((ingredient, index) => {
                    const isSelected = selectedSet.has(index)
                    const hasImage = ingredient.type === "image" && !!ingredient.url

                    return (
                        <Fragment key={`${ingredient.product}-${index}`}>
                            {index > 0 && <RowDivider inset={hasImage ? THUMB_SIZE + SPACING.m : 0} />}

                            <View style={styles.itemRow}>
                                <View style={styles.itemContent}>
                                    {hasImage && (
                                        <CustomImage
                                            url={ingredient.url!}
                                            height={THUMB_SIZE}
                                            width={THUMB_SIZE}
                                            style={styles.thumb}
                                        />
                                    )}

                                    <Text
                                        style={[
                                            styles.itemText,
                                            { color: isSelected ? vars.secondaryTextColor : vars.textColor },
                                        ]}
                                        numberOfLines={2}
                                    >
                                        {ingredient.product}
                                    </Text>
                                </View>

                                <PressableScale
                                    enabled={!isSelected}
                                    onPress={() => addSelectedItem(index)}
                                    hitSlop={6}
                                    accessibilityRole="button"
                                    accessibilityLabel={
                                        isSelected ? `${ingredient.product} added` : `Add ${ingredient.product}`
                                    }
                                    style={[
                                        styles.pill,
                                        {
                                            backgroundColor: isSelected ? vars.tints.mint : vars.accentSoftColor,
                                        },
                                    ]}
                                >
                                    {isSelected ? (
                                        <>
                                            <Check size={14} strokeWidth={2.8} color={vars.dots.mint} />
                                            <Text style={[styles.pillText, { color: vars.textColor }]}>Added</Text>
                                        </>
                                    ) : (
                                        <>
                                            <Plus size={14} strokeWidth={2.8} color={vars.accentColor} />
                                            <Text style={[styles.pillText, { color: vars.accentColor }]}>Add</Text>
                                        </>
                                    )}
                                </PressableScale>
                            </View>
                        </Fragment>
                    )
                })}
            </View>
        </Card>
    )
}

const styles = StyleSheet.create({
    card: {
        padding: CARD_PADDING,
        paddingBottom: 6,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        marginBottom: SPACING.s,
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
    pill: {
        minHeight: 34,
        paddingHorizontal: 12,
        borderRadius: BORDER_RADIUS_FULL,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 4,
    },
    addAllPill: {
        minWidth: 76,
    },
    pillText: {
        fontFamily: DISPLAY_FONT,
        fontSize: 14,
        fontWeight: "700",
    },
    list: {},
    itemRow: {
        minHeight: 56,
        paddingVertical: 8,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    itemContent: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        paddingRight: SPACING.s,
    },
    thumb: {
        borderRadius: BORDER_RADIUS_S,
    },
    itemText: {
        flex: 1,
        fontSize: 16,
        fontWeight: "500",
    },
})
