import { useState } from "react"
import { NativeSyntheticEvent, StyleSheet, View } from "react-native"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import { useUserRecipes } from "@/features/recipes/recipeQueries"
import { useSuggestionsStore } from "@/features/suggestions/useSuggestionsStore"
import ContextMenu, { ContextMenuOnPressNativeEvent } from "react-native-context-menu-view"
import * as Haptics from "expo-haptics"
import useThemes from "@/theme/useThemes"
import { addProduct, cleanName } from "@/features/shopping-list/productActions"
import { updateRecipe } from "@/features/recipes/recipeActions"
import { Check, ImagePlus, Plus } from "lucide-react-native"
import { Product } from "@/types/generated/models/product"
import { recipesClient } from "@/features/recipes/api"
import { RecipeSummary } from "@/types/generated/models/recipe_summary"
import { BORDER_RADIUS_FULL } from "@/theme/tokens"

const BUTTON_SIZE = 40
const ICON_SIZE = 18

type Props = {
    product: Product
    mode: "image" | "text"
}

export default function AddButton({ product, mode }: Props) {
    const { vars } = useThemes()
    const user = useSettingsStore((state) => state.user)
    const userRecipes = useUserRecipes()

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

        const name = cleanName(`${product.brand}: ${product.name}`)

        if (!(await addProduct({ name, url: product.image, category: product.category }))) return
        useSuggestionsStore.getState().learnProduct(name)

        setAddedToList(true)
    }

    const addToRecipe = async (recipe: RecipeSummary) => {
        if (!user) return

        const details = await recipesClient.getRecipe(recipe.id)
        if (!details) return

        const ingredient =
            mode === "image"
                ? { product: "", type: "image", url: product.image }
                : { product: product.name, type: "text", url: "" }

        await updateRecipe({ ...details, ingredients: [...(details.ingredients ?? []), ingredient] })
    }

    const handlePress = async ({ nativeEvent }: NativeSyntheticEvent<ContextMenuOnPressNativeEvent>) => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft)

        // By place in the menu: two recipes can have the same title.
        const [section, index] = nativeEvent.indexPath
        if (section === 0) return addToList()

        const recipe = userRecipes[index]
        if (recipe) await addToRecipe(recipe)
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
