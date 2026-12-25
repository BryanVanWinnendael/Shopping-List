import { memo } from "react"
import { StyleSheet, Text, View } from "react-native"
import CategoryIcon from "@/features/categories/components/categoryIcon"
import AddButton from "@/features/product-search/components/addButton"
import useThemes from "@/theme/useThemes"
import CustomImage from "@/components/customImage"
import { Product as ProductType } from "@/types/generated/models/product"
import { BORDER_RADIUS_L, BORDER_RADIUS_M, DISPLAY_FONT, SPACING } from "@/theme/tokens"

type Props = {
    product: ProductType
}

const IMAGE_SIZE = 64

export default memo(function SearchResult({ product }: Props) {
    const { vars, getLabelColor } = useThemes()

    return (
        <View style={[styles.card, { backgroundColor: vars.surfaceColor }, vars.cardShadow]}>
            <View style={[styles.imageTile, { backgroundColor: vars.secondaryBackgroundColor }]}>
                <CustomImage style={styles.image} url={product.image} height={IMAGE_SIZE} width={IMAGE_SIZE} />
            </View>

            <View style={styles.info}>
                <Text
                    numberOfLines={2}
                    style={[styles.productName, { color: vars.textColor, fontSize: vars.textSize }]}
                >
                    {product.name}
                </Text>
                <Text
                    numberOfLines={1}
                    style={[styles.brandName, { color: getLabelColor(), fontSize: vars.labelSize }]}
                >
                    {product.brand}
                </Text>
                <View style={styles.categoryContainer}>
                    <CategoryIcon category={product.category} size={22} svgSizeSmaller={11} />
                    <Text
                        numberOfLines={1}
                        style={[styles.categoryText, { color: vars.secondaryTextColor, fontSize: vars.labelSize }]}
                    >
                        {product.category}
                    </Text>
                </View>
            </View>

            {!__DEV__ && (
                <View style={styles.buttons}>
                    <AddButton product={product} mode="image" />
                    <AddButton product={product} mode="text" />
                </View>
            )}
        </View>
    )
})

const styles = StyleSheet.create({
    card: {
        flexDirection: "row",
        alignItems: "center",
        borderRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
        padding: SPACING.m,
        marginBottom: SPACING.m,
        gap: SPACING.m,
    },
    imageTile: {
        width: IMAGE_SIZE,
        height: IMAGE_SIZE,
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
        overflow: "hidden",
    },
    image: {
        borderRadius: BORDER_RADIUS_M,
    },
    info: {
        flex: 1,
        justifyContent: "center",
    },
    productName: {
        fontFamily: DISPLAY_FONT,
        fontWeight: "700",
        marginBottom: 2,
    },
    brandName: {
        fontWeight: "500",
    },
    categoryContainer: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        marginTop: 6,
    },
    categoryText: {
        flexShrink: 1,
        fontWeight: "500",
        textTransform: "capitalize",
    },
    buttons: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.s,
    },
})
