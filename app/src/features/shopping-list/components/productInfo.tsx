import { StyleSheet, Text, View } from "react-native"
import CustomImage from "@/components/customImage"
import CategoryIcon from "@/features/categories/components/categoryIcon"
import { Product } from "@/features/shopping-list/types"
import { BORDER_RADIUS_L, BORDER_RADIUS_M, DISPLAY_FONT, SPACING } from "@/theme/tokens"
import useThemes from "@/theme/useThemes"

const IMAGE_SIZE = 64

/** What a product card on the list shows: its photo or category, name and who added it. */
export default function ProductInfo({ product }: { product: Product }) {
    const { vars, getLabelColor } = useThemes()

    return (
        <>
            {product.url ? (
                <CustomImage url={product.url} style={styles.image} height={IMAGE_SIZE} width={IMAGE_SIZE} />
            ) : (
                <CategoryIcon category={product.category} />
            )}

            <View style={styles.textContainer}>
                <Text style={[styles.name, { fontSize: vars.textSize, color: vars.textColor }]}>{product.name}</Text>

                <Text
                    numberOfLines={1}
                    style={[styles.addedBy, { fontSize: vars.labelSize, color: getLabelColor(product.user) }]}
                >
                    added by {product.user}
                </Text>
            </View>
        </>
    )
}

export const productCardStyle = StyleSheet.create({
    card: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        paddingVertical: SPACING.m,
        paddingLeft: SPACING.m,
        paddingRight: SPACING.l,
        minHeight: 72,
        borderRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
    },
}).card

const styles = StyleSheet.create({
    image: {
        borderRadius: BORDER_RADIUS_M,
    },
    textContainer: {
        flex: 1,
        minWidth: 0,
        gap: 3,
    },
    name: {
        fontFamily: DISPLAY_FONT,
        fontWeight: "600",
        flexWrap: "wrap",
    },
    addedBy: {
        fontWeight: "500",
    },
})
