import { useState } from "react"
import { StyleSheet, View } from "react-native"
import { useSettingsStore } from "@/stores/useSettingsStore"
import { useRecipesStore } from "@/stores/useRecipesStore"
import { useSuggestionsStore } from "@/stores/useSuggestionsStore"
import ContextMenu from "react-native-context-menu-view"
import * as Haptics from "expo-haptics"
import useThemes from "@/hooks/themes/useThemes"
import { useProductsList } from "@/hooks/products-list/useProductsList"
import { useUpdateRecipe } from "@/hooks/recipes/useUpdateRecipe"
import { Check, ImagePlus, Plus } from "lucide-react-native"
import { Product } from "@/types/generated/models/product"
import { recipesClient } from "@/lib/recipes"
import { RecipeSummary } from "@/types/generated/models/recipe_summary"
import { UpdateRecipeRequest } from "@/types/recipes"
import { BORDER_RADIUS_FULL } from "@/lib/theme"

const BUTTON_SIZE = 40
const ICON_SIZE = 18

type Props = {
    product: Product
    mode: "image" | "text"
}

export default function AddButton({ product, mode }: Props) {
    const { vars } = useThemes()
    const { user } = useSettingsStore()
    const { userRecipes } = useRecipesStore()
    const { actions: updateRecipeActions } = useUpdateRecipe()
    const { actions: productsListActions } = useProductsList()

    const [addedToList, setAddedToList] = useState(false)

    const actions = [
        {
            title: "Add to List",
            systemIcon: "plus",
        },
        {
            title: "Add to Recipes",
            systemIcon: "book",
            actions:
                userRecipes.length > 0
                    ? userRecipes.map((recipe) => ({
                          title: recipe.title,
                      }))
                    : [
                          {
                              title: "You don't have any recipes",
                              disabled: true,
                          },
                      ],
        },
    ]

    const addToList = async () => {
        if (!user || addedToList) return

        let trimmed = `${product.brand}: ${product.name.trim()}`
        if (trimmed.endsWith(".")) trimmed = trimmed.slice(0, -1)

        await productsListActions.createProduct(trimmed, product.image, null, product.category)
        useSuggestionsStore.getState().learnProduct(trimmed)

        setAddedToList(true)
    }

    const addToRecipe = async (recipe: RecipeSummary) => {
        if (!user) return

        const toAdd =
            mode === "image"
                ? {
                      item: "",
                      type: "image" as const,
                      url: product.image,
                  }
                : {
                      item: product.name,
                      type: "text" as const,
                      url: "",
                  }

        const detailRecipe = await recipesClient.getRecipe(recipe.id)
        if (!detailRecipe) return

        const updatedRecipe = {
            ...detailRecipe,
            ingredients: [...(detailRecipe.ingredients ?? []), toAdd],
        }

        await updateRecipeActions.updateRecipe(updatedRecipe as UpdateRecipeRequest, [])
    }

    const handlePress = async (e: any) => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft)

        const { name } = e.nativeEvent

        if (name === "Add to List") {
            await addToList()
            return
        }

        const recipe = userRecipes.find((r) => r.title === name)
        if (recipe) {
            await addToRecipe(recipe)
        }
    }

    const isAdded = addedToList

    // Text mode is the everyday action, so it gets the accent; image mode stays quiet.
    const isPrimary = mode === "text"
    const Icon = isAdded ? Check : isPrimary ? Plus : ImagePlus
    const background = isAdded ? vars.tints.mint : isPrimary ? vars.accentColor : vars.secondaryBackgroundColor
    const foreground = isAdded ? vars.dots.mint : isPrimary ? vars.onAccentColor : vars.textColor
    const label = isAdded ? "Added" : mode === "image" ? "Add image" : "Add text"

    return (
        <ContextMenu dropdownMenuMode actions={actions} onPress={handlePress}>
            <View
                accessible
                accessibilityRole="button"
                accessibilityLabel={label}
                style={[styles.button, { backgroundColor: background }]}
            >
                <Icon size={ICON_SIZE} strokeWidth={2.4} color={foreground} />
            </View>
        </ContextMenu>
    )
}

const styles = StyleSheet.create({
    button: {
        width: BUTTON_SIZE,
        height: BUTTON_SIZE,
        borderRadius: BORDER_RADIUS_FULL,
        alignItems: "center",
        justifyContent: "center",
    },
})
