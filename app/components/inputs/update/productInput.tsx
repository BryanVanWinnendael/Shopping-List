import { useState } from "react"
import { StyleSheet, TextInput } from "react-native"
import useThemes from "@/hooks/themes/useThemes"
import { BAR_FONT_SIZE, BAR_PADDING_H, BORDER_RADIUS_M, COMPOSER_MIN_HEIGHT } from "@/lib/theme"
import { Product } from "@/types/list"

type Props = {
    product: Product | null
    value: string
    updateName: (value: string) => void
    updateProduct: () => void
}

export default function ProductInput({ product, value, updateName, updateProduct }: Props) {
    const { vars, appearance } = useThemes()

    // Start from the edited value or the product name, then let the user change it freely (including clearing it).
    const [text, setText] = useState(value || product?.name || "")

    const handleChange = (next: string) => {
        setText(next)
        updateName(next)
    }

    return (
        <TextInput
            autoFocus
            value={text}
            onChangeText={handleChange}
            placeholder="Edit product..."
            placeholderTextColor={vars.secondaryTextColor}
            keyboardAppearance={appearance}
            returnKeyType="done"
            onSubmitEditing={updateProduct}
            accessibilityLabel="Product name"
            style={[styles.textInput, { color: vars.textColor, backgroundColor: vars.secondaryBackgroundColor }]}
        />
    )
}

const styles = StyleSheet.create({
    textInput: {
        minHeight: COMPOSER_MIN_HEIGHT,
        maxHeight: 120,
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
        paddingHorizontal: BAR_PADDING_H,
        paddingVertical: 14,
        fontSize: BAR_FONT_SIZE,
        fontWeight: "400",
    },
})
