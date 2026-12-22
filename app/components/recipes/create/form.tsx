import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"
import { useState } from "react"
import { Plus } from "lucide-react-native"
import FormError from "@/components/native/formError"
import { useCreateRecipeForm } from "@/hooks/recipes/useCreateRecipeForm"
import Ingredient from "@/components/recipes/create/ingredient"
import { useCreateRecipe } from "@/hooks/recipes/useCreateRecipe"
import CustomSwitch from "@/components/customSwitch"
import ImageInput from "@/components/inputs/imageInput"
import MealTypeSegment from "@/components/recipes/mealTypeSegment"
import CountryInput from "@/components/recipes/countryInput"
import useThemes from "@/hooks/themes/useThemes"
import Toast from "react-native-toast-message"
import Instruction from "@/components/recipes/create/instruction"
import { delay } from "@/lib/utils"
import { PillButton } from "@/components/ui"
import { FieldLabel, RemoveButton, SubmitButton, useInputStyle } from "@/components/recipes/formParts"
import { BORDER_RADIUS_M, SPACING } from "@/lib/theme"

type Props = {
    onClose: () => void
}

const SUBMIT_DELAY_MS = 2000

const parseNumericField = (value: string) => {
    if (value.trim() === "") return 0
    const parsed = Number(value)
    return Number.isNaN(parsed) ? 0 : parsed
}

export default function Form({ onClose }: Props) {
    const { vars, appearance } = useThemes()
    const { actions: addRecipeActions, states: addRecipeStates } = useCreateRecipe()
    const { actions: addRecipeFormActions, states: addRecipeFormStates } = useCreateRecipeForm()
    const [error, setError] = useState<string | null>(null)

    const createRecipe = async () => {
        const createRecipeRequest = addRecipeFormActions.getCreateRecipeRequest()

        if (!createRecipeRequest) {
            setError("Title cannot be empty")
            return
        }

        setError(null)
        addRecipeActions.setLoading(true)

        const response = await addRecipeActions.createRecipe(createRecipeRequest)

        await delay(SUBMIT_DELAY_MS)

        addRecipeActions.setLoading(false)

        if (response) {
            Toast.show({
                type: "success",
                text1: "Recipe created successfully",
            })

            addRecipeFormActions.reset()
            onClose()
        } else {
            setError("Failed to create recipe. Please try again.")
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
                        value={addRecipeFormStates.title}
                        onChangeText={addRecipeFormActions.setTitle}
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

                    <CustomSwitch
                        value={addRecipeFormStates.publicRecipe}
                        onChange={addRecipeFormActions.setPublicRecipe}
                    />
                </View>

                <View style={styles.section}>
                    <FieldLabel label="Banner" />

                    {addRecipeFormStates.banner ? (
                        <View style={styles.bannerContainer}>
                            <Image
                                source={{
                                    uri: addRecipeFormStates.banner,
                                }}
                                style={styles.banner}
                            />

                            <View style={styles.bannerClose}>
                                <RemoveButton
                                    label="Remove banner"
                                    onPress={() => addRecipeFormActions.setBannerImage(null, null)}
                                />
                            </View>
                        </View>
                    ) : (
                        <ImageInput type="recipe" onPick={addRecipeFormActions.setBannerImage} />
                    )}
                </View>

                <View style={styles.section}>
                    <FieldLabel label="Source URL" />

                    <TextInput
                        value={addRecipeFormStates.source}
                        onChangeText={addRecipeFormActions.setSource}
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

                    <MealTypeSegment value={addRecipeFormStates.mealType} onChange={addRecipeFormActions.setMealType} />
                </View>

                <View style={styles.section}>
                    <FieldLabel label="Country" />

                    <CountryInput
                        value={addRecipeFormStates.countryObject}
                        onChange={addRecipeFormActions.setCountryObject}
                    />
                </View>

                <View style={styles.inlineFields}>
                    <View style={styles.inlineField}>
                        <FieldLabel label="Time (min)" />

                        <TextInput
                            value={String(addRecipeFormStates.time)}
                            onChangeText={(value) => addRecipeFormActions.setTime(parseNumericField(value))}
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
                            value={String(addRecipeFormStates.persons)}
                            onChangeText={(value) => addRecipeFormActions.setPersons(parseNumericField(value))}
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
                        {addRecipeFormStates.ingredients.map((ingredient, i) => (
                            <Ingredient
                                key={i}
                                ingredient={ingredient}
                                index={i}
                                onUpdate={addRecipeFormActions.updateIngredient}
                                onRemove={addRecipeFormActions.removeIngredient}
                            />
                        ))}
                    </View>

                    <PillButton
                        label="Add ingredient"
                        variant="ghost"
                        Icon={Plus}
                        onPress={addRecipeFormActions.addIngredient}
                        style={styles.addButton}
                    />
                </View>

                <View style={styles.section}>
                    <FieldLabel label="Instructions" />

                    <View style={styles.stack}>
                        {addRecipeFormStates.instructions.map((instruction, i) => (
                            <Instruction
                                key={i}
                                instruction={instruction}
                                index={i}
                                onUpdate={addRecipeFormActions.updateInstruction}
                                onRemove={addRecipeFormActions.removeInstruction}
                            />
                        ))}
                    </View>

                    <PillButton
                        label="Add step"
                        variant="ghost"
                        Icon={Plus}
                        onPress={addRecipeFormActions.addInstruction}
                        style={styles.addButton}
                    />
                </View>
            </ScrollView>

            <View style={[styles.createButtonContainer, { backgroundColor: vars.backgroundColor }]}>
                <FormError message={error} onDismiss={() => setError(null)} />
                <SubmitButton label="Create recipe" loading={addRecipeStates.loading} onPress={createRecipe} />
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
    createButtonContainer: {
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 10,
    },
})
