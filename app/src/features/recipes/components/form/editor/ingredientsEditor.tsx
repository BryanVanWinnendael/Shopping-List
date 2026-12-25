import { memo, useCallback } from "react"
import { StyleSheet, View } from "react-native"
import { Image } from "expo-image"
import ImageInput from "@/components/inputs/imageInput"
import { LeadingTools } from "@/features/recipes/components/form/editor/editableRow"
import RowsEditor from "@/features/recipes/components/form/editor/rowsEditor"
import { RemoveButton } from "@/features/recipes/components/form/formParts"
import { isBlankIngredient } from "@/features/recipes/recipeRows"
import { BORDER_RADIUS_S, COMPOSER_BUTTON_SIZE } from "@/theme/tokens"
import { Ingredient } from "@/features/recipes/types"

type Props = {
    ingredients: Ingredient[]
    onChange: (ingredients: Ingredient[]) => void
    /** An already uploaded photo is no longer used. */
    onPhotoRemoved?: (url: string) => void
    onGrow: () => void
}

const METRICS = { rowHeight: 56, leadingSize: COMPOSER_BUTTON_SIZE, lineHeight: 21 }

const getText = (ingredient: Ingredient) => ingredient.product ?? ""
const withText = (ingredient: Ingredient | null, product: string): Ingredient =>
    ingredient ? { ...ingredient, product } : { product, type: "text" }
const getPlaceholder = () => "Ingredient"

export default memo(function IngredientsEditor({ ingredients, onChange, onPhotoRemoved, onGrow }: Props) {
    const releasePhoto = useCallback(
        ({ url }: Ingredient) => {
            if (url) onPhotoRemoved?.(url)
        },
        [onPhotoRemoved]
    )

    const renderLeading = useCallback(
        (ingredient: Ingredient, _index: number, { update, setRaised }: LeadingTools<Ingredient>) => {
            const uri = ingredient.url ?? ingredient.image?.uri

            if (!uri) {
                return (
                    <ImageInput
                        type="row"
                        onFocus={() => setRaised(true)}
                        onBlur={() => setRaised(false)}
                        onPick={(_, image) => update((current) => ({ ...current, image, type: "image" }))}
                    />
                )
            }

            return (
                <View>
                    <Image source={uri} contentFit="cover" style={styles.photo} />

                    <View style={styles.removePhoto}>
                        <RemoveButton
                            label="Remove photo"
                            size={20}
                            onPress={() => {
                                releasePhoto(ingredient)
                                update((current) => ({ ...current, image: undefined, url: null, type: "text" }))
                            }}
                        />
                    </View>
                </View>
            )
        },
        [releasePhoto]
    )

    return (
        <RowsEditor
            label="Ingredients"
            noun="ingredient"
            hint="Tip: paste a whole list and every line becomes an ingredient."
            items={ingredients}
            onChange={onChange}
            onRemove={releasePhoto}
            getText={getText}
            withText={withText}
            isBlank={isBlankIngredient}
            getPlaceholder={getPlaceholder}
            renderLeading={renderLeading}
            metrics={METRICS}
            onGrow={onGrow}
        />
    )
})

const styles = StyleSheet.create({
    photo: {
        width: COMPOSER_BUTTON_SIZE,
        height: COMPOSER_BUTTON_SIZE,
        borderRadius: BORDER_RADIUS_S,
    },
    removePhoto: {
        position: "absolute",
        top: -6,
        right: -6,
    },
})
