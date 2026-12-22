import { KeyboardAvoidingView, Modal as NativeModal, Platform, Pressable, StyleSheet, View } from "react-native"

import ProductPreview from "@/components/products-list/productPreview"
import CloseButton from "@/components/inputs/update/closeButton"
import ProductInput from "@/components/inputs/update/productInput"
import { DisplayText, PillButton } from "@/components/ui"
import useThemes from "@/hooks/themes/useThemes"
import { BORDER_RADIUS_XL, SPACING } from "@/lib/theme"
import { Product } from "@/types/list"

type Props = {
    isOpen: boolean
    closeUpdateModal: () => void
    product: Product | null
    name: string
    updateName: (name: string) => void
    updateProduct: () => void
}

export function Modal({ isOpen, closeUpdateModal, product, name, updateName, updateProduct }: Props) {
    const { vars, isLight } = useThemes()

    return (
        <NativeModal transparent animationType="fade" visible={isOpen} onRequestClose={closeUpdateModal}>
            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.fill}>
                {/* Tapping the dimmed ground closes, like before. */}
                <Pressable
                    onPress={closeUpdateModal}
                    accessibilityLabel="Close"
                    style={[
                        StyleSheet.absoluteFill,
                        { backgroundColor: vars.scrimColor, opacity: isLight ? 0.28 : 0.6 },
                    ]}
                />

                <View style={[styles.card, { backgroundColor: vars.backgroundColor }, vars.floatShadow]}>
                    <View style={styles.titleRow}>
                        <DisplayText style={styles.title} numberOfLines={1}>
                            Edit product
                        </DisplayText>
                        <CloseButton close={closeUpdateModal} />
                    </View>

                    {product && <ProductPreview product={product} />}

                    <ProductInput
                        product={product}
                        value={name}
                        updateName={updateName}
                        updateProduct={updateProduct}
                    />

                    <View style={styles.actions}>
                        <PillButton label="Cancel" variant="ghost" onPress={closeUpdateModal} style={styles.action} />
                        <PillButton label="Save" onPress={updateProduct} style={styles.action} />
                    </View>
                </View>
            </KeyboardAvoidingView>
        </NativeModal>
    )
}

const styles = StyleSheet.create({
    fill: {
        flex: 1,
        justifyContent: "flex-end",
    },
    card: {
        marginHorizontal: SPACING.m,
        marginBottom: SPACING.m,
        padding: SPACING.xl,
        paddingTop: SPACING.l,
        gap: SPACING.l,
        borderRadius: BORDER_RADIUS_XL,
        borderCurve: "continuous",
    },
    titleRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: SPACING.m,
    },
    title: {
        fontSize: 20,
        flexShrink: 1,
    },
    actions: {
        flexDirection: "row",
        gap: SPACING.m,
    },
    action: {
        flex: 1,
    },
})
