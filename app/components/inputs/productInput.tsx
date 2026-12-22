import { useEffect, useRef, useState } from "react"
import { ActivityIndicator, Image, StyleSheet, TextInput, type TextInputInstance, View } from "react-native"
import { PressableScale } from "pressto"
import * as ImagePicker from "expo-image-picker"
import { useSharedValue, withTiming } from "react-native-reanimated"
import { ArrowUp, X } from "lucide-react-native"
import { useProductsList } from "@/hooks/products-list/useProductsList"
import ImageInput from "@/components/inputs/imageInput"
import useThemes from "@/hooks/themes/useThemes"
import LiquidGlassView from "@/components/native/liquidGlassView"
import {
    BAR_FONT_SIZE,
    BAR_PADDING_H,
    BORDER_RADIUS_FULL,
    BORDER_RADIUS_M,
    COMPOSER_MIN_HEIGHT,
    COMPOSER_SEND_SIZE,
    DOCK_BOTTOM,
    DOCK_GAP,
    DOCK_SIDE,
    FAB_SIZE,
} from "@/lib/theme"

type Props = {
    onFocus: () => void
    onBlur: () => void
}

export default function ProductInput({ onFocus, onBlur }: Props) {
    const { vars, appearance } = useThemes()
    const { actions, states } = useProductsList()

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

        setProductName("")
        setPreviewUrl(null)
        setImageFile(null)
    }

    useEffect(() => {
        previewHeight.set(withTiming(previewUrl ? 80 : 0, { duration: 200 }))
    }, [previewUrl])

    const isReady = Boolean(productName || previewUrl)

    return (
        <View style={styles.container}>
            <View style={styles.imageContainer}>
                {previewUrl ? (
                    <View style={styles.previewContainer}>
                        <Image source={{ uri: previewUrl }} resizeMode="cover" style={styles.previewImage} />

                        <LiquidGlassView style={styles.closeButtonGlass} isInteractive>
                            <PressableScale
                                onPress={removeImage}
                                hitSlop={8}
                                accessibilityRole="button"
                                accessibilityLabel="Remove image"
                                style={styles.closeButton}
                            >
                                <X size={14} strokeWidth={2.6} color={vars.textColor} />
                            </PressableScale>
                        </LiquidGlassView>
                    </View>
                ) : (
                    <ImageInput type="list" onPick={onPickFile} onFocus={onFocus} onBlur={onBlur} />
                )}
            </View>

            <LiquidGlassView style={styles.glassView} isInteractive>
                <View style={styles.inputRow}>
                    <TextInput
                        onFocus={onFocus}
                        onBlur={onBlur}
                        ref={inputRef}
                        keyboardAppearance={appearance}
                        placeholder="Add something..."
                        placeholderTextColor={vars.secondaryTextColor}
                        accessibilityLabel="New product"
                        value={productName}
                        onChangeText={setProductName}
                        returnKeyType="done"
                        style={[
                            styles.textInput,
                            {
                                color: vars.textColor,
                            },
                        ]}
                    />

                    <View style={styles.sendWrapper}>
                        <PressableScale
                            onPress={createProduct}
                            enabled={isReady && !states.loading}
                            accessibilityRole="button"
                            accessibilityLabel="Add product"
                            accessibilityState={{ disabled: !isReady || states.loading }}
                            style={[
                                styles.sendButton,
                                {
                                    backgroundColor: vars.accentColor,
                                    opacity: !isReady || states.loading ? 0.4 : 1,
                                },
                            ]}
                        >
                            {states.loading ? (
                                <ActivityIndicator size="small" color={vars.onAccentColor} />
                            ) : (
                                <ArrowUp size={20} color={vars.onAccentColor} strokeWidth={2.6} />
                            )}
                        </PressableScale>
                    </View>
                </View>
            </LiquidGlassView>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: DOCK_SIDE,
        paddingBottom: DOCK_BOTTOM,
        gap: DOCK_GAP,
    },
    imageContainer: {
        width: FAB_SIZE,
        height: FAB_SIZE,
        position: "relative",
        zIndex: 100,
        overflow: "visible",
    },
    previewContainer: {
        width: FAB_SIZE,
        height: FAB_SIZE,
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
        overflow: "visible",
        position: "relative",
    },
    previewImage: {
        width: FAB_SIZE,
        height: FAB_SIZE,
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
    },
    closeButtonGlass: {
        position: "absolute",
        top: -6,
        right: -6,
        width: 24,
        height: 24,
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
    glassView: {
        flex: 1,
        minHeight: COMPOSER_MIN_HEIGHT,
        maxHeight: 120,
        borderRadius: BORDER_RADIUS_FULL,
        borderCurve: "continuous",
        paddingLeft: BAR_PADDING_H + 3,
        paddingRight: 8,
        paddingVertical: 4,
        justifyContent: "center",
    },
    inputRow: {
        flexDirection: "row",
        alignItems: "center",
        minHeight: 40,
    },
    textInput: {
        flex: 1,
        minHeight: 40,
        maxHeight: 110,
        paddingVertical: 8,
        paddingHorizontal: 2,
        fontSize: BAR_FONT_SIZE,
        fontWeight: "400",
    },
    sendWrapper: {
        width: COMPOSER_SEND_SIZE,
        height: COMPOSER_SEND_SIZE,
        alignItems: "center",
        justifyContent: "center",
        marginLeft: 8,
    },
    sendButton: {
        width: COMPOSER_SEND_SIZE,
        height: COMPOSER_SEND_SIZE,
        borderRadius: BORDER_RADIUS_FULL,
        alignItems: "center",
        justifyContent: "center",
    },
})
