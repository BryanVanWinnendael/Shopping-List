import { Fragment } from "react"
import { ScrollView, StyleSheet, Text } from "react-native"
import { PressableScale } from "pressto"

import CategoryIcon from "@/features/categories/components/categoryIcon"
import { Card, RowDivider } from "@/components/ui"
import useThemes from "@/theme/useThemes"
import { Category } from "@/types/generated/models/category"
import { SPACING } from "@/theme/tokens"
import { CATEGORY_ORDER } from "@/features/categories/categoryOrder"

type Props = {
    updateCategory: (category: Category) => void
}

const ICON_SIZE = 38

const label = (category: string) => category.charAt(0).toUpperCase() + category.slice(1)

export default function CategoryOptions({ updateCategory }: Props) {
    const { vars } = useThemes()

    return (
        <ScrollView style={styles.list} contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
            <Card style={styles.card}>
                {CATEGORY_ORDER.map((category, index) => (
                    <Fragment key={category}>
                        {index > 0 && <RowDivider inset={SPACING.l + ICON_SIZE + SPACING.m} />}
                        <PressableScale
                            onPress={() => updateCategory(category)}
                            accessibilityRole="button"
                            style={styles.row}
                        >
                            <CategoryIcon category={category} size={ICON_SIZE} svgSizeSmaller={5} />
                            <Text style={[styles.label, { color: vars.textColor }]}>{label(category)}</Text>
                        </PressableScale>
                    </Fragment>
                ))}
            </Card>
        </ScrollView>
    )
}

const styles = StyleSheet.create({
    list: {
        flex: 1,
    },
    listContent: {
        paddingHorizontal: SPACING.l,
        paddingTop: SPACING.xs,
        paddingBottom: SPACING.xl,
    },
    card: {
        padding: 0,
        paddingVertical: SPACING.xs,
    },
    row: {
        minHeight: 56,
        paddingHorizontal: SPACING.l,
        paddingVertical: SPACING.s,
        gap: SPACING.m,
        flexDirection: "row",
        alignItems: "center",
    },
    label: {
        flex: 1,
        fontSize: 17,
        fontWeight: "500",
    },
})
