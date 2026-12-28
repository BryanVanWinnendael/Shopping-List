import { Fragment, useState } from "react"
import { ActivityIndicator, StyleSheet, Text, View } from "react-native"
import { Check, Plus, ShoppingBasket } from "lucide-react-native"
import { PressableScale } from "pressto"
import { addProduct } from "@/features/shopping-list/productActions"
import { showProblem, showProgress, showSuccess } from "@/lib/toast"
import useThemes from "@/theme/useThemes"
import CustomImage from "@/components/customImage"
import { RecipePage } from "@/features/recipes/types"
import { Card, DisplayText, RowDivider, TintBadge } from "@/components/ui"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_S, DISPLAY_FONT, SPACING } from "@/theme/tokens"

type Props = {
    recipe: RecipePage
}

const CARD_PADDING = 18
const THUMB_SIZE = 40

export default function IngredientsList({ recipe }: Props) {
    const { vars } = useThemes()

    const [added, setAdded] = useState<Set<number>>(new Set())
    const [loadingAll, setLoadingAll] = useState(false)

    const ingredients = recipe.ingredients ?? []
    const allAdded = ingredients.length > 0 && added.size === ingredients.length

    const add = async (index: number) => {
        const { product, url } = ingredients[index]
        // Only public recipes get their own block on the list; those of private ones go between the rest.
        const recipeRef = recipe.public ? { id: recipe.id, title: recipe.title } : null

        const isAdded = await addProduct({ name: product, url, recipe: recipeRef })
        if (isAdded) setAdded((current) => new Set(current).add(index))
        return isAdded
    }

    const addAll = async () => {
        showProgress("Adding all ingredients")
        setLoadingAll(true)

        const results = await Promise.all(ingredients.map((_, index) => added.has(index) || add(index)))
        setLoadingAll(false)

        if (results.every(Boolean)) showSuccess("Ingredients added")
        else showProblem("Some ingredients couldn't be added", "Those still have a plus. Tap it to try again.")
    }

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
                    const isAdded = added.has(index)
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
                                            { color: isAdded ? vars.secondaryTextColor : vars.textColor },
                                        ]}
                                        numberOfLines={2}
                                    >
                                        {ingredient.product}
                                    </Text>
                                </View>

                                <PressableScale
                                    enabled={!isAdded}
                                    onPress={() => add(index).catch(console.log)}
                                    hitSlop={6}
                                    accessibilityRole="button"
                                    accessibilityLabel={
                                        isAdded ? `${ingredient.product} added` : `Add ${ingredient.product}`
                                    }
                                    style={[
                                        styles.pill,
                                        {
                                            backgroundColor: isAdded ? vars.tints.mint : vars.accentSoftColor,
                                        },
                                    ]}
                                >
                                    {isAdded ? (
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
