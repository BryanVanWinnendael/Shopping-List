import { StyleSheet, Text, View } from "react-native"
import { useProductsListStore } from "@/stores/useProductsListStore"
import useThemes from "@/hooks/themes/useThemes"

export default function ListHeader() {
    const { vars } = useThemes()
    const totalProducts = useProductsListStore((state) => (state.products ? Object.keys(state.products).length : 0))

    return (
        <View style={styles.container}>
            <Text numberOfLines={1} style={[styles.countText, { color: vars.textColor }]}>
                {totalProducts} {totalProducts === 1 ? "product" : "products"}
            </Text>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        height: 40,
        justifyContent: "center",
        alignItems: "center",
        flexShrink: 0,
    },
    countText: {
        fontWeight: "600",
        fontSize: 16,
        includeFontPadding: false,
        flexShrink: 0,
        flexWrap: "nowrap",
    },
})
