import { useState } from "react"
import { Modal, Pressable, StyleSheet, TextInput, View } from "react-native"
import { X } from "lucide-react-native"
import KeyboardPadding from "@/components/keyboardPadding"
import { DisplayText, PillButton, RoundButton } from "@/components/ui"
import ProductInfo, { productCardStyle } from "@/features/shopping-list/components/productInfo"
import { renameProduct } from "@/features/shopping-list/productActions"
import { Product } from "@/features/shopping-list/types"
import {
    BAR_FONT_SIZE,
    BAR_PADDING_H,
    BORDER_RADIUS_M,
    BORDER_RADIUS_XL,
    COMPOSER_MIN_HEIGHT,
    SPACING,
} from "@/theme/tokens"
import useThemes from "@/theme/useThemes"

type Props = {
    /** Stays set while the modal fades out. */
    product: Product | null
    visible: boolean
    onClose: () => void
}

export default function EditProductModal({ product, visible, onClose }: Props) {
    return (
        <Modal transparent animationType="fade" visible={visible} onRequestClose={onClose}>
            {/* Starts afresh every time, because a closed modal has no content. */}
            {product && <Editor product={product} onClose={onClose} />}
        </Modal>
    )
}

function Editor({ product, onClose }: { product: Product; onClose: () => void }) {
    const { vars, isLight, appearance } = useThemes()
    const [name, setName] = useState(product.name)

    const save = async () => {
        await renameProduct(product, name)
        onClose()
    }

    return (
        <KeyboardPadding style={styles.fill} androidBehavior="height">
            {/* Tapping the dimmed ground closes, like before. */}
            <Pressable
                onPress={onClose}
                accessibilityLabel="Close"
                style={[StyleSheet.absoluteFill, { backgroundColor: vars.scrimColor, opacity: isLight ? 0.28 : 0.6 }]}
            />

            <View style={[styles.card, { backgroundColor: vars.backgroundColor }, vars.floatShadow]}>
                <View style={styles.titleRow}>
                    <DisplayText style={styles.title} numberOfLines={1}>
                        Edit product
                    </DisplayText>
                    <RoundButton Icon={X} label="Close" onPress={onClose} size={36} />
                </View>

                <View style={[productCardStyle, { backgroundColor: vars.surfaceColor }, vars.cardShadow]}>
                    <ProductInfo product={{ ...product, name }} />
                </View>

                <TextInput
                    autoFocus
                    value={name}
                    onChangeText={setName}
                    placeholder="Edit product..."
                    placeholderTextColor={vars.secondaryTextColor}
                    keyboardAppearance={appearance}
                    returnKeyType="done"
                    onSubmitEditing={save}
                    accessibilityLabel="Product name"
                    style={[styles.input, { color: vars.textColor, backgroundColor: vars.secondaryBackgroundColor }]}
                />

                <View style={styles.actions}>
                    <PillButton label="Cancel" variant="ghost" onPress={onClose} style={styles.action} />
                    <PillButton label="Save" onPress={save} style={styles.action} />
                </View>
            </View>
        </KeyboardPadding>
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
    input: {
        minHeight: COMPOSER_MIN_HEIGHT,
        maxHeight: 120,
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
        paddingHorizontal: BAR_PADDING_H,
        paddingVertical: 14,
        fontSize: BAR_FONT_SIZE,
        fontWeight: "400",
    },
    actions: {
        flexDirection: "row",
        gap: SPACING.m,
    },
    action: {
        flex: 1,
    },
})
