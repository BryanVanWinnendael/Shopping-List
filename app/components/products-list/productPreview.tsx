import { StyleSheet, Text, View } from "react-native"

import { Product } from "@/types/list"
import CategoryIcon from "@/components/categoryIcon"
import useThemes from "@/hooks/themes/useThemes"
import CustomImage from "@/components/customImage"
import { BORDER_RADIUS_L, BORDER_RADIUS_M, DISPLAY_FONT, SPACING } from "@/lib/theme"

type Props = {
    product: Product
}

const IMAGE_SIZE = 64

export default function ProductPreview({ product }: Props) {
    const { vars, actions } = useThemes()

    return (
        <View style={[styles.container, { backgroundColor: vars.surfaceColor }, vars.cardShadow]}>
            {product.url ? (
                <CustomImage url={product.url} style={styles.image} height={IMAGE_SIZE} width={IMAGE_SIZE} />
            ) : (
                <CategoryIcon category={product.category} />
            )}

            <View style={styles.textContainer}>
                <Text style={[styles.productName, { fontSize: vars.textSize, color: vars.textColor }]}>
                    {product.name}
                </Text>

                <Text
                    numberOfLines={1}
                    style={[styles.addedBy, { fontSize: vars.labelSize, color: actions.getLabelColor(product.user) }]}
                >
                    added by {product.user}
                </Text>
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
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
    textContainer: {
        flex: 1,
        minWidth: 0,
        gap: 3,
    },
    productName: {
        fontFamily: DISPLAY_FONT,
        fontWeight: "600",
        flexWrap: "wrap",
    },
    addedBy: {
        fontWeight: "500",
    },
    image: {
        borderRadius: BORDER_RADIUS_M,
    },
})
