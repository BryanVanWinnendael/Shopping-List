import { Image, StyleSheet, Text, TextInput, View } from "react-native"
import { Ingredient as IngredientType } from "@/types/recipes"
import useThemes from "@/hooks/themes/useThemes"
import { ImagePlus } from "lucide-react-native"
import ImageInput from "@/components/inputs/imageInput"
import { Card } from "@/components/ui"
import { formStyles, RemoveButton } from "@/components/recipes/formParts"
import { BORDER_RADIUS_M, BORDER_RADIUS_S } from "@/lib/theme"

type Props = {
    ingredient: IngredientType
    index: number
    onUpdate: (index: number, field: keyof IngredientType, value: any) => void
    onRemove: (index: number) => void
}

export default function Ingredient({ ingredient, index, onUpdate, onRemove }: Props) {
    const { vars, appearance } = useThemes()

    return (
        <Card style={styles.card}>
            <View style={styles.inputRow}>
                <TextInput
                    value={ingredient.product ?? ""}
                    onChangeText={(value) => onUpdate(index, "product", value)}
                    placeholder="Ingredient"
                    placeholderTextColor={vars.secondaryTextColor}
                    selectionColor={vars.accentColor}
                    returnKeyType="done"
                    keyboardAppearance={appearance}
                    style={[
                        formStyles.input,
                        styles.productInput,
                        {
                            backgroundColor: vars.secondaryBackgroundColor,
                            color: vars.textColor,
                        },
                    ]}
                />

                <RemoveButton label="Remove ingredient" onPress={() => onRemove(index)} />
            </View>

            {ingredient.image ? (
                <View style={[styles.imageWrapper, { backgroundColor: vars.secondaryBackgroundColor }]}>
                    <Image
                        source={{
                            uri: ingredient.image.uri,
                        }}
                        style={styles.image}
                        resizeMode="contain"
                    />

                    <View style={styles.imageRemoveWrapper}>
                        <RemoveButton
                            label="Remove image"
                            onPress={() => {
                                onUpdate(index, "image", undefined)
                                onUpdate(index, "type", "text")
                            }}
                        />
                    </View>
                </View>
            ) : (
                <View style={[styles.emptyImage, { backgroundColor: vars.secondaryBackgroundColor }]}>
                    <View style={[styles.emptyIcon, { backgroundColor: vars.surfaceColor }]}>
                        <ImagePlus size={18} color={vars.secondaryTextColor} strokeWidth={2.2} />
                    </View>

                    <View style={styles.emptyTextBlock}>
                        <Text style={[styles.emptyTitle, { color: vars.textColor }]}>Add image</Text>
                        <Text style={[styles.emptySubtitle, { color: vars.secondaryTextColor }]}>Optional</Text>
                    </View>

                    <ImageInput
                        type="recipe"
                        onPick={(_, asset) => {
                            onUpdate(index, "image", asset)
                            onUpdate(index, "type", "image")
                        }}
                    />
                </View>
            )}
        </Card>
    )
}

const styles = StyleSheet.create({
    card: {
        padding: 12,
        gap: 10,
    },
    inputRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    },
    productInput: {
        flex: 1,
        height: 48,
        paddingVertical: 0,
    },
    imageWrapper: {
        width: "100%",
        maxHeight: 300,
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
        overflow: "hidden",
        position: "relative",
    },
    image: {
        width: "100%",
        height: 220,
    },
    imageRemoveWrapper: {
        position: "absolute",
        top: 8,
        right: 8,
        zIndex: 5,
    },
    emptyImage: {
        height: 68,
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
        overflow: "visible",
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 14,
        position: "relative",
        zIndex: 1000,
    },
    emptyIcon: {
        width: 38,
        height: 38,
        borderRadius: BORDER_RADIUS_S,
        borderCurve: "continuous",
        justifyContent: "center",
        alignItems: "center",
        marginRight: 11,
    },
    emptyTextBlock: {
        flex: 1,
    },
    emptyTitle: {
        fontSize: 15,
        fontWeight: "500",
    },
    emptySubtitle: {
        fontSize: 12,
        marginTop: 2,
    },
})
