import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"
import { useState } from "react"
import { Plus } from "lucide-react-native"
import FormError from "@/components/native/formError"
import { useUpdateRecipeForm } from "@/hooks/recipes/useUpdateRecipeForm"
import { useUpdateRecipe } from "@/hooks/recipes/useUpdateRecipe"
import Ingredient from "@/components/recipes/update/ingredient"
import Instruction from "@/components/recipes/update/instruction"
import CustomSwitch from "@/components/customSwitch"
import ImageInput from "@/components/inputs/imageInput"
import MealTypeSegment from "@/components/recipes/mealTypeSegment"
import CountryInput from "@/components/recipes/countryInput"
import useThemes from "@/hooks/themes/useThemes"
import Toast from "react-native-toast-message"
import { delay } from "@/lib/utils"
import { Recipe } from "@/types/generated/models/recipe"
import { PillButton } from "@/components/ui"
import { FieldLabel, RemoveButton, SubmitButton, useInputStyle } from "@/components/recipes/formParts"
import { BORDER_RADIUS_M, SPACING } from "@/lib/theme"

type Props = {
    recipe: Recipe
    close: () => void
    updateRecipeDetails: (recipe: Recipe) => void
}

const SUBMIT_DELAY_MS = 2000

const parseNumericField = (value: string) => {
    if (value.trim() === "") return 0
    const parsed = Number(value)
    return Number.isNaN(parsed) ? 0 : parsed
}

export default function EditRecipeForm({ recipe, close, updateRecipeDetails }: Props) {
    const { vars, appearance } = useThemes()
    const { states: formStates, actions: formActions } = useUpdateRecipeForm(recipe)
    const { states: editStates, actions: editActions } = useUpdateRecipe()
    const [error, setError] = useState<string | null>(null)

    const updateRecipe = async () => {
        const mappedRequest = formActions.getUpdateRecipeRequest()

        if (!mappedRequest) {
            setError("Title cannot be empty")
            return
        }

        setError(null)
        editActions.setLoading(true)

        const response = await editActions.updateRecipe(mappedRequest, formStates.imagesToDelete)

        await delay(SUBMIT_DELAY_MS)

        editActions.setLoading(false)

        if (response) {
            Toast.show({
                type: "success",
                text1: "Recipe updated successfully",
            })

            updateRecipeDetails(response)
            close()
        } else {
            setError("Failed to update recipe. Please try again.")
        }
    }

    const dynamicInputStyle = useInputStyle()

    return (
        <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : "height"}>
            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                automaticallyAdjustKeyboardInsets
            >
                <View style={styles.section}>
                    <FieldLabel label="Title" required />

                    <TextInput
                        value={formStates.title}
                        onChangeText={formActions.setTitle}
                        style={dynamicInputStyle}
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

                    <CustomSwitch value={formStates.publicRecipe} onChange={formActions.setPublicRecipe} />
                </View>

                <View style={styles.section}>
                    <FieldLabel label="Banner" />

                    {formStates.banner ? (
                        <View style={styles.bannerContainer}>
                            <Image
                                source={{
                                    uri:
                                        typeof formStates.banner === "string"
                                            ? formStates.banner
                                            : formStates.banner.uri,
                                }}
                                style={styles.banner}
                            />

                            <View style={styles.bannerClose}>
                                <RemoveButton
                                    label="Remove banner"
                                    onPress={() => formActions.setBannerImage(null, null)}
                                />
                            </View>
                        </View>
                    ) : (
                        <ImageInput type="recipe" onPick={formActions.setBannerImage} />
                    )}
                </View>

                <View style={styles.section}>
                    <FieldLabel label="Source URL" />

                    <TextInput
                        value={formStates.source}
                        onChangeText={formActions.setSource}
                        style={dynamicInputStyle}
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

                    <MealTypeSegment value={formStates.mealType} onChange={formActions.setMealType} />
                </View>

                <View style={styles.section}>
                    <FieldLabel label="Country" />

                    <CountryInput value={formStates.countryObject} onChange={formActions.setCountryObject} />
                </View>

                <View style={styles.inlineFields}>
                    <View style={styles.inlineField}>
                        <FieldLabel label="Time (min)" />

                        <TextInput
                            value={String(formStates.time)}
                            onChangeText={(value) => formActions.setTime(parseNumericField(value))}
                            keyboardType="numeric"
                            returnKeyType="done"
                            style={dynamicInputStyle}
                            placeholder="e.g. 45"
                            placeholderTextColor={vars.secondaryTextColor}
                            selectionColor={vars.accentColor}
                            keyboardAppearance={appearance}
                        />
                    </View>

                    <View style={styles.inlineField}>
                        <FieldLabel label="Persons" />

                        <TextInput
                            value={String(formStates.persons)}
                            onChangeText={(value) => formActions.setPersons(parseNumericField(value))}
                            keyboardType="numeric"
                            returnKeyType="done"
                            style={dynamicInputStyle}
                            placeholder="e.g. 4"
                            placeholderTextColor={vars.secondaryTextColor}
                            selectionColor={vars.accentColor}
                            keyboardAppearance={appearance}
                        />
                    </View>
                </View>

                <View style={styles.section}>
                    <FieldLabel label="Ingredients" />

                    <View style={styles.stack}>
                        {formStates.ingredients.map((ingredient, i) => (
                            <Ingredient
                                key={i}
                                ingredient={ingredient}
                                index={i}
                                onUpdate={(index, field, value) =>
                                    formActions.updateIngredient(index, {
                                        [field]: value,
                                    })
                                }
                                onRemove={formActions.deleteIngredient}
                                onRemoveImage={formActions.deleteIngredientImage}
                            />
                        ))}
                    </View>

                    <PillButton
                        label="Add ingredient"
                        variant="ghost"
                        Icon={Plus}
                        onPress={formActions.createIngredient}
                        style={styles.addButton}
                    />
                </View>

                <View style={styles.section}>
                    <FieldLabel label="Instructions" />

                    <View style={styles.stack}>
                        {formStates.instructions.map((instruction, i) => (
                            <Instruction
                                key={i}
                                instruction={instruction}
                                index={i}
                                onUpdate={(index, value) => formActions.updateInstruction(index, value)}
                                onRemove={formActions.deleteInstruction}
                            />
                        ))}
                    </View>

                    <PillButton
                        label="Add step"
                        variant="ghost"
                        Icon={Plus}
                        onPress={formActions.createInstruction}
                        style={styles.addButton}
                    />
                </View>
            </ScrollView>

            <View style={[styles.updateButtonContainer, { backgroundColor: vars.backgroundColor }]}>
                <FormError message={error} onDismiss={() => setError(null)} />
                <SubmitButton label="Save changes" loading={editStates.loading} onPress={updateRecipe} />
            </View>
        </KeyboardAvoidingView>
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
    stack: {
        gap: 10,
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
    addButton: {
        marginTop: SPACING.m,
    },
    updateButtonContainer: {
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 10,
    },
})
