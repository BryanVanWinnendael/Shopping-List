import { useCallback, useMemo, useState } from "react"
import { ActivityIndicator, StyleSheet, Text, View } from "react-native"
import { Check, ShoppingBasket } from "lucide-react-native"
import { PressableScale } from "pressto"
import { useProductsList } from "@/hooks/products-list/useProductsList"
import useThemes from "@/hooks/themes/useThemes"
import CustomImage from "@/components/customImage"
import Toast from "react-native-toast-message"
import { Recipe } from "@/types/generated/models/recipe"
import { BORDER_RADIUS_L, BORDER_RADIUS_M } from "@/lib/theme"

type Props = {
    recipe: Recipe
}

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
        <View
            style={[
                styles.container,
                {
                    backgroundColor: vars.secondaryBackgroundColor,
                },
            ]}
        >
            {/* Header */}
            <View style={styles.header}>
                <View style={styles.titleContainer}>
                    <View
                        style={[
                            styles.iconWrapper,
                            {
                                backgroundColor: `${vars.accentColor}18`,
                            },
                        ]}
                    >
                        <ShoppingBasket size={19} strokeWidth={2.2} color={vars.accentColor} />
                    </View>

                    <View style={styles.textBlock}>
                        <Text style={[styles.title, { color: vars.textColor }]}>Ingredients</Text>

                        <Text style={styles.subtitle}>Add ingredients to your shopping list</Text>
                    </View>
                </View>

                <PressableScale
                    onPress={addAll}
                    enabled={!allAdded && !loadingAll}
                    style={[
                        styles.addAllButton,
                        {
                            backgroundColor: allAdded ? `${vars.accentColor}14` : vars.backgroundColor,
                            borderColor: vars.secondaryBorderColor,
                            opacity: loadingAll ? 0.6 : 1,
                        },
                    ]}
                >
                    {loadingAll ? (
                        <ActivityIndicator size="small" color={vars.accentColor} />
                    ) : allAdded ? (
                        <>
                            <Check size={15} strokeWidth={2.5} color={vars.accentColor} />

                            <Text style={[styles.addAllText, { color: vars.accentColor }]}>Added</Text>
                        </>
                    ) : (
                        <Text style={[styles.addAllText, { color: vars.textColor }]}>Add All</Text>
                    )}
                </PressableScale>
            </View>

            {/* Ingredients */}
            <View style={styles.list}>
                {ingredients.map((ingredient, index) => {
                    const isSelected = selectedSet.has(index)

                    return (
                        <View
                            key={`${ingredient.product}-${index}`}
                            style={[
                                styles.itemRow,
                                {
                                    backgroundColor: vars.backgroundColor,
                                    borderColor: vars.secondaryBorderColor,
                                },
                            ]}
                        >
                            <View style={styles.itemContent}>
                                {ingredient.type === "image" && ingredient.url && (
                                    <CustomImage url={ingredient.url} height={40} width={40} />
                                )}

                                <Text style={[styles.itemText, { color: vars.textColor }]} numberOfLines={1}>
                                    {ingredient.product}
                                </Text>
                            </View>

                            <PressableScale
                                enabled={!isSelected}
                                onPress={() => addSelectedItem(index)}
                                style={[
                                    styles.itemButton,
                                    {
                                        backgroundColor: isSelected ? `${vars.accentColor}12` : "transparent",
                                    },
                                ]}
                            >
                                {isSelected ? (
                                    <>
                                        <Check size={15} strokeWidth={2.5} color={vars.accentColor} />

                                        <Text
                                            style={[
                                                styles.itemButtonText,
                                                {
                                                    color: vars.accentColor,
                                                },
                                            ]}
                                        >
                                            Added
                                        </Text>
                                    </>
                                ) : (
                                    <Text
                                        style={[
                                            styles.itemButtonText,
                                            {
                                                color: vars.accentColor,
                                            },
                                        ]}
                                    >
                                        Add
                                    </Text>
                                )}
                            </PressableScale>
                        </View>
                    )
                })}
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        borderRadius: BORDER_RADIUS_L,
        padding: 14,
        gap: 12,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    titleContainer: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: 11,
        paddingRight: 10,
    },
    iconWrapper: {
        width: 40,
        height: 40,
        borderRadius: BORDER_RADIUS_M,
        justifyContent: "center",
        alignItems: "center",
    },
    textBlock: {
        flex: 1,
    },
    title: {
        fontSize: 17,
        fontWeight: "700",
        letterSpacing: -0.2,
    },
    subtitle: {
        marginTop: 2,
        fontSize: 12.5,
        color: "#8E8E93",
    },
    addAllButton: {
        minHeight: 34,
        paddingHorizontal: 12,
        borderRadius: BORDER_RADIUS_M,
        borderWidth: StyleSheet.hairlineWidth,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 5,
    },
    addAllText: {
        fontSize: 13,
        fontWeight: "600",
    },
    list: {
        gap: 7,
    },
    itemRow: {
        minHeight: 58,
        borderRadius: BORDER_RADIUS_M,
        paddingHorizontal: 10,
        paddingVertical: 9,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        borderWidth: StyleSheet.hairlineWidth,
    },
    itemContent: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        paddingRight: 8,
    },
    itemText: {
        flex: 1,
        fontSize: 15,
        fontWeight: "500",
        letterSpacing: -0.1,
    },
    itemButton: {
        minHeight: 32,
        paddingHorizontal: 10,
        borderRadius: BORDER_RADIUS_M,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 4,
    },
    itemButtonText: {
        fontSize: 13,
        fontWeight: "600",
    },
})
