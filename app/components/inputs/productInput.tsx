import { useEffect, useRef, useState } from "react"
import { Image, StyleSheet, type TextInputInstance, View } from "react-native"
import { PressableScale } from "pressto"
import * as ImagePicker from "expo-image-picker"
import { useSharedValue, withTiming } from "react-native-reanimated"
import { X } from "lucide-react-native"
import { useProductsList } from "@/hooks/products-list/useProductsList"
import ImageInput from "@/components/inputs/imageInput"
import SuggestionsBar from "@/components/suggestions/suggestionsBar"
import { useSuggestionsStore } from "@/stores/useSuggestionsStore"
import useThemes from "@/hooks/themes/useThemes"
import Composer from "@/components/inputs/composer"
import LiquidGlassView from "@/components/native/liquidGlassView"
import { BORDER_RADIUS_FULL, COMPOSER_BUTTON_SIZE } from "@/lib/theme"

type Props = {
    onFocus: () => void
    onBlur: () => void
}

export default function ProductInput({ onFocus, onBlur }: Props) {
    const { vars } = useThemes()
    const { actions, states } = useProductsList()
    const learnProduct = useSuggestionsStore((state) => state.learnProduct)

    const inputRef = useRef<TextInputInstance>(null)
    const previewHeight = useSharedValue(0)

    const [productName, setProductName] = useState("")
    const [previewUrl, setPreviewUrl] = useState<string | null>(null)
    const [imageFile, setImageFile] = useState<ImagePicker.ImagePickerAsset | null>(null)

    const removeImage = () => {
        setPreviewUrl(null)
        setImageFile(null)
    }

    const onPickFile = (uri: string, image: ImagePicker.ImagePickerAsset) => {
        setPreviewUrl(uri)
        setImageFile(image)
    }

    const createProduct = async () => {
        await actions.createProduct(productName, previewUrl, imageFile)
        learnProduct(productName)

        setProductName("")
        setPreviewUrl(null)
        setImageFile(null)
    }

    useEffect(() => {
        previewHeight.set(withTiming(previewUrl ? 80 : 0, { duration: 200 }))
    }, [previewUrl])

    const isReady = Boolean(productName || previewUrl)

    return (
        <View>
            {/* With a photo in the bar, the text is its caption. */}
            {previewUrl ? null : <SuggestionsBar query={productName} onAdd={() => setProductName("")} />}

            <Composer
                inputRef={inputRef}
                leading={
                    previewUrl ? (
                        <View>
                            <Image source={{ uri: previewUrl }} resizeMode="cover" style={styles.previewImage} />

                            <LiquidGlassView style={styles.closeButtonGlass} isInteractive>
                                <PressableScale
                                    onPress={removeImage}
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
                        <ImageInput type="list" onPick={onPickFile} onFocus={onFocus} onBlur={onBlur} />
                    )
                }
                onFocus={onFocus}
                onBlur={onBlur}
                placeholder="Add something..."
                accessibilityLabel="New product"
                value={productName}
                onChangeText={setProductName}
                returnKeyType="done"
                onSend={createProduct}
                sendLabel="Add product"
                canSend={isReady}
                loading={states.loading}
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
