import { StyleSheet, Text, View } from "react-native"
import { useProductsListStore } from "@/features/shopping-list/useProductsListStore"
import useThemes from "@/theme/useThemes"
import { DISPLAY_FONT } from "@/theme/tokens"

/** Home header: the product count, with a small accent dot while there's something to buy. Also tells when the phone is offline. */
export default function ProductCount() {
    const { vars } = useThemes()
    const totalProducts = useProductsListStore((state) => (state.products ? Object.keys(state.products).length : 0))

    const isOffline = useProductsListStore((state) => state.isOffline)
    const count = totalProducts === 0 ? "All done" : `${totalProducts} ${totalProducts === 1 ? "product" : "products"}`

    return (
        <View style={styles.row}>
            <View
                style={[
                    styles.dot,
                    { backgroundColor: totalProducts > 0 && !isOffline ? vars.accentColor : vars.secondaryBorderColor },
                ]}
            />
            <Text numberOfLines={1} style={[styles.countText, { color: vars.textColor }]}>
                {isOffline ? `${count} · Offline` : count}
            </Text>
        </View>
    )
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    countText: {
        fontFamily: DISPLAY_FONT,
        fontWeight: "700",
        fontSize: 16,
    },
})
