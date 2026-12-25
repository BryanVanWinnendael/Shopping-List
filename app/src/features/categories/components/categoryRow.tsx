import { Fragment, ReactNode } from "react"
import { StyleSheet, Text, View } from "react-native"
import { PressableScale } from "pressto"
import { ChevronRight } from "lucide-react-native"
import CategoryIcon from "@/features/categories/components/categoryIcon"
import { Card, RowDivider } from "@/components/ui"
import useThemes from "@/theme/useThemes"
import { Category } from "@/types/generated/models/category"
import { DISPLAY_FONT, SPACING } from "@/theme/tokens"

const ICON_SIZE = 40

/** Admin row: a product with its category badge; tap to change the category. */
export function CategoryRow({
    name,
    category,
    detail,
    onPress,
}: {
    name: string
    category: Category
    detail?: string
    onPress: () => void
}) {
    const { vars } = useThemes()

    return (
        <PressableScale
            onPress={onPress}
            accessibilityRole="button"
            accessibilityHint="Change the category"
            style={styles.row}
        >
            <CategoryIcon category={category} size={ICON_SIZE} svgSizeSmaller={4} />

            <View style={styles.text}>
                <Text numberOfLines={2} style={[styles.name, { color: vars.textColor }]}>
                    {name}
                </Text>
                <Text numberOfLines={1} style={[styles.detail, { color: vars.secondaryTextColor }]}>
                    {detail ? `${category} · ${detail}` : category}
                </Text>
            </View>

            <ChevronRight size={18} color={vars.secondaryTextColor} strokeWidth={2.4} />
        </PressableScale>
    )
}

/** Groups rows in one white card with inset hairlines. */
export function CategoryRowGroup({ children }: { children: ReactNode[] }) {
    return (
        <Card style={styles.card}>
            {children.map((child, index) => (
                <Fragment key={index}>
                    {index > 0 && <RowDivider inset={SPACING.l + ICON_SIZE + SPACING.m} />}
                    {child}
                </Fragment>
            ))}
        </Card>
    )
}

const styles = StyleSheet.create({
    card: {
        padding: 0,
        paddingVertical: SPACING.xs,
    },
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        minHeight: 64,
        paddingVertical: 10,
        paddingHorizontal: SPACING.l,
    },
    text: {
        flex: 1,
        minWidth: 0,
    },
    name: {
        fontFamily: DISPLAY_FONT,
        fontSize: 17,
        fontWeight: "600",
    },
    detail: {
        fontSize: 13,
        marginTop: 2,
    },
})
