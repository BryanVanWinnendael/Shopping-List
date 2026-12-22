import { ActivityIndicator, StyleSheet, TextInput, View } from "react-native"
import { ArrowUp } from "lucide-react-native"
import LiquidGlassView from "@/components/native/liquidGlassView"
import { PressableScale } from "pressto"
import useThemes from "@/hooks/themes/useThemes"
import {
    BAR_FONT_SIZE,
    BAR_PADDING_H,
    BORDER_RADIUS_FULL,
    COMPOSER_MIN_HEIGHT,
    COMPOSER_SEND_SIZE,
    DOCK_BOTTOM,
    DOCK_SIDE,
} from "@/lib/theme"

type Props = {
    createCronProduct: () => void
    setProduct: (product: string) => void
    product: string
    loading: boolean
}

export default function Input({ createCronProduct, setProduct, product, loading }: Props) {
    const { vars, appearance } = useThemes()

    const isReady = Boolean(product)

    return (
        <View style={styles.container}>
            <LiquidGlassView style={styles.bar}>
                <View style={styles.inputRow}>
                    <TextInput
                        keyboardAppearance={appearance}
                        placeholder="Add a weekly item"
                        placeholderTextColor={vars.secondaryTextColor}
                        selectionColor={vars.accentColor}
                        value={product}
                        onChangeText={setProduct}
                        style={[
                            styles.textInput,
                            {
                                color: vars.textColor,
                            },
                        ]}
                        returnKeyType="done"
                        onSubmitEditing={() => {
                            if (product) {
                                createCronProduct()
                            }
                        }}
                    />

                    <View style={styles.sendWrapper}>
                        <PressableScale
                            onPress={createCronProduct}
                            enabled={isReady && !loading}
                            accessibilityRole="button"
                            accessibilityLabel="Add to weekly list"
                            accessibilityState={{ disabled: !isReady || loading, busy: loading }}
                            style={[
                                styles.sendButton,
                                {
                                    backgroundColor:
                                        isReady || loading ? vars.accentColor : vars.secondaryBackgroundColor,
                                },
                            ]}
                        >
                            {loading ? (
                                <ActivityIndicator size="small" color={vars.onAccentColor} />
                            ) : (
                                <ArrowUp
                                    size={20}
                                    color={isReady ? vars.onAccentColor : vars.secondaryTextColor}
                                    strokeWidth={2.6}
                                />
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
        paddingHorizontal: DOCK_SIDE,
        paddingBottom: DOCK_BOTTOM,
    },
    // No overflow clipping here, so the floating surface keeps its shadow.
    bar: {
        minHeight: COMPOSER_MIN_HEIGHT,
        maxHeight: 120,
        borderRadius: COMPOSER_MIN_HEIGHT / 2,
        borderCurve: "continuous",
        paddingLeft: BAR_PADDING_H + 3,
        paddingRight: (COMPOSER_MIN_HEIGHT - COMPOSER_SEND_SIZE) / 2,
        paddingVertical: (COMPOSER_MIN_HEIGHT - COMPOSER_SEND_SIZE) / 2,
        justifyContent: "center",
    },
    inputRow: {
        flexDirection: "row",
        alignItems: "flex-end",
        minHeight: COMPOSER_SEND_SIZE,
    },
    textInput: {
        flex: 1,
        minHeight: COMPOSER_SEND_SIZE,
        maxHeight: 104,
        paddingVertical: 7,
        paddingHorizontal: 0,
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
