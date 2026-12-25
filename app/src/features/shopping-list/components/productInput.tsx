import { useState } from "react"
import { Image, StyleSheet, View } from "react-native"
import { PressableScale } from "pressto"
import { ImagePickerAsset } from "expo-image-picker"
import { X } from "lucide-react-native"
import { addProduct } from "@/features/shopping-list/productActions"
import ImageInput from "@/components/inputs/imageInput"
import SuggestionsBar from "@/features/suggestions/components/suggestionsBar"
import { useSuggestionsStore } from "@/features/suggestions/useSuggestionsStore"
import useThemes from "@/theme/useThemes"
import Composer from "@/components/inputs/composer"
import LiquidGlassView from "@/components/liquidGlassView"
import { BORDER_RADIUS_FULL, COMPOSER_BUTTON_SIZE } from "@/theme/tokens"

type Props = {
    onFocus: () => void
    onBlur: () => void
}

export default function ProductInput({ onFocus, onBlur }: Props) {
    const { vars } = useThemes()
    const learnProduct = useSuggestionsStore((state) => state.learnProduct)

    const [productName, setProductName] = useState("")
    const [photo, setPhoto] = useState<ImagePickerAsset | null>(null)
    const [loading, setLoading] = useState(false)

    const send = async () => {
        setLoading(true)
        try {
            await addProduct({ name: productName, image: photo, url: photo?.uri })
        } finally {
            // Always clear the spinner, also when the upload or write fails.
            setLoading(false)
        }
        learnProduct(productName)

        setProductName("")
        setPhoto(null)
    }

    return (
        <View>
            {/* With a photo in the bar, the text is its caption. */}
            {photo ? null : <SuggestionsBar query={productName} onAdd={() => setProductName("")} />}

            <Composer
                leading={
                    photo ? (
                        <View>
                            <Image source={{ uri: photo.uri }} resizeMode="cover" style={styles.previewImage} />

                            <LiquidGlassView style={styles.closeButtonGlass}>
                                <PressableScale
                                    onPress={() => setPhoto(null)}
                                    hitSlop={8}
                                    accessibilityRole="button"
                                    accessibilityLabel="Remove image"
                                    style={styles.closeButton}
                                >
                                    <X size={12} strokeWidth={2.6} color={vars.textColor} />
                                </PressableScale>
                            </LiquidGlassView>
                        </View>
                    ) : (
                        <ImageInput
                            type="list"
                            onPick={(_uri, image) => setPhoto(image)}
                            onFocus={onFocus}
                            onBlur={onBlur}
                        />
                    )
                }
                onFocus={onFocus}
                onBlur={onBlur}
                placeholder="Add something..."
                accessibilityLabel="New product"
                value={productName}
                onChangeText={setProductName}
                returnKeyType="done"
                onSend={send}
                sendLabel="Add product"
                canSend={Boolean(productName || photo)}
                loading={loading}
            />
        </View>
    )
}

const styles = StyleSheet.create({
    previewImage: {
        width: COMPOSER_BUTTON_SIZE,
        height: COMPOSER_BUTTON_SIZE,
        borderRadius: BORDER_RADIUS_FULL,
    },
    closeButtonGlass: {
        position: "absolute",
        top: -6,
        right: -6,
        width: 22,
        height: 22,
        borderRadius: BORDER_RADIUS_FULL,
        alignItems: "center",
        justifyContent: "center",
    },
    closeButton: {
        width: "100%",
        height: "100%",
        alignItems: "center",
        justifyContent: "center",
    },
})
