import { View, StyleSheet } from "react-native"
import { memo } from "react"
import useThemes from "@/theme/useThemes"
import { CATEGORY_GLYPHS } from "@/features/categories/components/categoryGlyphs"
import { Category } from "@/types/generated/models/category"
import { TintKey } from "@/theme/palettes"

type Props = {
    category: Category
    size?: number
    /** How much smaller than usual to draw the glyph inside its badge. */
    svgSizeSmaller?: number
}

const GLYPH_SIZES: { default: number } & Partial<Record<Category, number>> = {
    snacks: 24,
    "sugar/desserts": 24,
    preserved: 28,
    remaining: 20,
    default: 26,
}

// Each category sits on one of the garden tints, grouped by aisle: bakery and
// pantry staples on butter, fresh produce and care on mint, cold and wet on
// sky, rich and savoury on peach, the odds and ends on lilac.
const CATEGORY_TINTS: Record<Category, TintKey> = {
    bread: "butter",
    breakfast: "butter",
    carbs: "butter",
    dairy: "butter",
    snacks: "butter",
    "fruit/vegetables": "mint",
    hygiene: "mint",
    housekeeping: "mint",
    drinks: "sky",
    fish: "sky",
    fridge: "sky",
    freezer: "sky",
    meat: "peach",
    "sauce/spices": "peach",
    "sugar/desserts": "peach",
    world: "lilac",
    preserved: "lilac",
    remaining: "lilac",
}

// Memoized: it's in every list row and builds a sizeable SVG tree.
export default memo(function CategoryIcon({ category, size = 48, svgSizeSmaller = 0 }: Props) {
    const { vars } = useThemes()
    const known: Category = category in CATEGORY_TINTS ? category : "remaining"
    const tint = CATEGORY_TINTS[known]
    // Soft tinted square with the glyph in the tint's solid swatch; cut-outs use the field color.
    const bg = vars.tints[tint]
    const Glyph = CATEGORY_GLYPHS[known]

    return (
        <View style={[styles.wrapper, { width: size, height: size, borderRadius: size * 0.34, backgroundColor: bg }]}>
            <Glyph size={(GLYPH_SIZES[known] ?? GLYPH_SIZES.default) - svgSizeSmaller} fg={vars.dots[tint]} bg={bg} />
        </View>
    )
})

const styles = StyleSheet.create({
    wrapper: {
        borderCurve: "continuous",
        justifyContent: "center",
        alignItems: "center",
    },
})
