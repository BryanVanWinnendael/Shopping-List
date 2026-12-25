import { useCallback, useState } from "react"
import { Image, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"
import * as Haptics from "expo-haptics"
import CustomSwitch from "@/components/customSwitch"
import FormError from "@/components/formError"
import ImageInput from "@/components/inputs/imageInput"
import KeyboardPadding from "@/components/keyboardPadding"
import CountryInput from "@/features/recipes/components/countryInput"
import IngredientsEditor from "@/features/recipes/components/form/editor/ingredientsEditor"
import InstructionsEditor from "@/features/recipes/components/form/editor/instructionsEditor"
import { FieldLabel, RemoveButton, SubmitButton, useInputStyle } from "@/features/recipes/components/form/formParts"
import MealTypeSegment from "@/features/recipes/components/mealTypeSegment"
import { useRecipeForm } from "@/features/recipes/hooks/useRecipeForm"
import useRevealInput from "@/features/recipes/hooks/useRevealInput"
import { createRecipe, updateRecipe } from "@/features/recipes/recipeActions"
import { Ingredient } from "@/features/recipes/types"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import { explainError } from "@/lib/errors"
import { ErrorHandler } from "@/lib/http"
import { showSuccess } from "@/lib/toast"
import { delay } from "@/lib/utils"
import { BORDER_RADIUS_M, SPACING } from "@/theme/tokens"
import useThemes from "@/theme/useThemes"
import { Recipe } from "@/types/generated/models/recipe"

type Props = {
    /** The recipe to change; without one the form makes a new recipe. */
    recipe?: Recipe
    onSaved: (recipe: Recipe) => void
}

/** Of the sheet around the form. */
export const FORM_SNAP_POINTS = ["55%", "75%", "100%"]

/** How long the sheet slides down. */
const CLOSE_MS = 350

const toNumber = (value: string) => Number(value) || 0

export default function RecipeForm({ recipe, onSaved }: Props) {
    const { vars, appearance } = useThemes()
    const inputStyle = useInputStyle()
    const user = useSettingsStore((state) => state.user)

    const { values, unusedPhotos, update, setBanner, releasePhoto, reset, toRequest } = useRecipeForm(recipe)
    const { scrollProps, contentProps, footerProps, revealGrownInput } = useRevealInput()
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState<string | null>(null)

    // The editors only render again when their own rows change.
    const setIngredients = useCallback((ingredients: Ingredient[]) => update({ ingredients }), [update])
    const setInstructions = useCallback((instructions: string[]) => update({ instructions }), [update])

    const save = async () => {
        if (!values.title.trim() || !user) return setError("Title cannot be empty")

        setError(null)
        setSaving(true)

        const request = { ...toRequest(), user }
        const showInForm: ErrorHandler = (code) => setError(`Couldn't save the recipe. ${explainError(code)}`)
        const saved = recipe
            ? await updateRecipe({ ...request, id: recipe.id }, unusedPhotos, showInForm)
            : await createRecipe(request, showInForm)

        if (!saved) return setSaving(false)

        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
        showSuccess(`Recipe ${recipe ? "saved" : "created"}`)
        onSaved(saved)

        // Out of sight, so nobody sees the form become empty.
        await delay(CLOSE_MS)
        setSaving(false)
        if (!recipe) reset()
    }

    return (
        <KeyboardPadding style={styles.container} androidBehavior="height">
            <ScrollView
                {...scrollProps}
                style={styles.scrollView}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                <View {...contentProps} style={styles.scrollContent}>
                    <View style={styles.section}>
                        <FieldLabel label="Title" required />

                        <TextInput
                            value={values.title}
                            onChangeText={(title) => update({ title })}
                            style={inputStyle}
                            placeholder="Recipe title"
                            placeholderTextColor={vars.secondaryTextColor}
                            selectionColor={vars.accentColor}
                            keyboardAppearance={appearance}
                        />
                    </View>

                    <View style={styles.rowSection}>
                        <View style={styles.labelBlock}>
                            <Text style={[styles.rowTitle, { color: vars.textColor }]}>Public</Text>

                            <Text style={[styles.hint, { color: vars.secondaryTextColor }]}>
                                Make this recipe visible to others
                            </Text>
                        </View>

                        <CustomSwitch value={values.public} onChange={(isPublic) => update({ public: isPublic })} />
                    </View>

                    <View style={styles.section}>
                        <FieldLabel label="Banner" />

                        {values.banner ? (
                            <View style={styles.bannerContainer}>
                                <Image
                                    source={{
                                        uri: typeof values.banner === "string" ? values.banner : values.banner.uri,
                                    }}
                                    style={styles.banner}
                                />

                                <View style={styles.bannerClose}>
                                    <RemoveButton label="Remove banner" onPress={() => setBanner(null)} />
                                </View>
                            </View>
                        ) : (
                            <ImageInput type="recipe" onPick={(_uri, image) => setBanner(image)} />
                        )}
                    </View>

                    <View style={styles.section}>
                        <FieldLabel label="Source URL" />

                        <TextInput
                            value={values.source}
                            onChangeText={(source) => update({ source })}
                            style={inputStyle}
                            placeholder="https://..."
                            placeholderTextColor={vars.secondaryTextColor}
                            selectionColor={vars.accentColor}
                            autoCapitalize="none"
                            autoCorrect={false}
                            keyboardAppearance={appearance}
                        />
                    </View>

                    <View style={styles.section}>
                        <FieldLabel label="Meal type" />

                        <MealTypeSegment value={values.mealType} onChange={(mealType) => update({ mealType })} />
                    </View>

                    <View style={styles.section}>
                        <FieldLabel label="Country" />

                        <CountryInput value={values.country} onChange={(country) => update({ country })} />
                    </View>

                    <View style={styles.inlineFields}>
                        <View style={styles.inlineField}>
                            <FieldLabel label="Time (min)" />

                            <TextInput
                                value={String(values.time)}
                                onChangeText={(value) => update({ time: toNumber(value) })}
                                keyboardType="numeric"
                                returnKeyType="done"
                                style={inputStyle}
                                placeholder="e.g. 45"
                                placeholderTextColor={vars.secondaryTextColor}
                                selectionColor={vars.accentColor}
                                keyboardAppearance={appearance}
                            />
                        </View>

                        <View style={styles.inlineField}>
                            <FieldLabel label="Persons" />

                            <TextInput
                                value={String(values.persons)}
                                onChangeText={(value) => update({ persons: toNumber(value) })}
                                keyboardType="numeric"
                                returnKeyType="done"
                                style={inputStyle}
                                placeholder="e.g. 4"
                                placeholderTextColor={vars.secondaryTextColor}
                                selectionColor={vars.accentColor}
                                keyboardAppearance={appearance}
                            />
                        </View>
                    </View>

                    <IngredientsEditor
                        ingredients={values.ingredients}
                        onChange={setIngredients}
                        onPhotoRemoved={releasePhoto}
                        onGrow={revealGrownInput}
                    />

                    <InstructionsEditor
                        instructions={values.instructions}
                        onChange={setInstructions}
                        onGrow={revealGrownInput}
                    />
                </View>
            </ScrollView>

            <View {...footerProps} style={[styles.footer, { backgroundColor: vars.backgroundColor }]}>
                <FormError message={error} onDismiss={() => setError(null)} />
                <SubmitButton label={recipe ? "Save changes" : "Create recipe"} loading={saving} onPress={save} />
            </View>
        </KeyboardPadding>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: 20,
        paddingTop: SPACING.s,
        paddingBottom: 100,
    },
    section: {
        marginBottom: SPACING.xl,
    },
    rowSection: {
        minHeight: 52,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: SPACING.xl,
    },
    labelBlock: {
        flex: 1,
        marginRight: SPACING.l,
    },
    rowTitle: {
        fontWeight: "600",
        fontSize: 15,
    },
    hint: {
        fontSize: 13,
        marginTop: 2,
    },
    inlineFields: {
        flexDirection: "row",
        gap: SPACING.m,
        marginBottom: SPACING.xl,
    },
    inlineField: {
        flex: 1,
    },
    bannerContainer: {
        position: "relative",
        width: 140,
        height: 140,
    },
    banner: {
        width: 140,
        height: 140,
        borderRadius: BORDER_RADIUS_M,
    },
    bannerClose: {
        position: "absolute",
        top: -8,
        right: -8,
        zIndex: 1,
    },
    footer: {
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 10,
    },
})
