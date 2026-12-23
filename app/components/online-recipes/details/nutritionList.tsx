import { StyleSheet, Text, View } from "react-native"
import { DisplayText, SectionTitle } from "@/components/ui"
import useThemes, { TintKey } from "@/hooks/themes/useThemes"
import { BORDER_RADIUS_M, SPACING } from "@/lib/theme"
import { Nutrition } from "@/types/generated/models/nutrition"

type Props = {
    nutrition: Nutrition
}

const ITEMS: { label: string; key: keyof Nutrition; tint: TintKey }[] = [
    { label: "Calories", key: "calories", tint: "peach" },
    { label: "Carbs", key: "carbohydrates", tint: "butter" },
    { label: "Sugars", key: "sugars", tint: "butter" },
    { label: "Fat", key: "fat", tint: "sky" },
    { label: "Sat. fat", key: "saturatedFat", tint: "sky" },
    { label: "Protein", key: "protein", tint: "mint" },
    { label: "Fiber", key: "fiber", tint: "mint" },
]

export default function NutritionList({ nutrition }: Props) {
    const { vars } = useThemes()

    return (
        <View style={styles.container}>
            <SectionTitle>Nutrition</SectionTitle>

            <View style={styles.grid}>
                {ITEMS.map(({ label, key, tint }) => (
                    <View key={key} style={[styles.tile, { backgroundColor: vars.tints[tint] }]}>
                        <DisplayText numberOfLines={1} style={styles.value}>
                            {nutrition[key] ?? "-"}
                        </DisplayText>
                        <Text numberOfLines={1} style={[styles.label, { color: vars.secondaryTextColor }]}>
                            {label}
                        </Text>
                    </View>
                ))}
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        marginTop: SPACING.xl,
    },
    grid: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: SPACING.s,
    },
    tile: {
        // Three per row; the last row keeps the same tile width.
        width: "31.5%",
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
        paddingHorizontal: SPACING.m,
        paddingVertical: SPACING.m,
    },
    value: {
        fontSize: 17,
    },
    label: {
        marginTop: 2,
        fontSize: 13,
        fontWeight: "500",
    },
})
