import { RefObject } from "react"
import { StyleSheet, Text, View } from "react-native"
import AppBottomSheet, { BottomSheetRef } from "@/components/bottom-sheet/appBottomSheet"
import CategoryOptions from "@/features/categories/components/categoryOptions"
import useThemes from "@/theme/useThemes"
import { Category } from "@/types/generated/models/category"
import { DISPLAY_FONT, SPACING } from "@/theme/tokens"

const SNAP_POINTS = ["45%", "70%"]

type Props = {
    sheetRef: RefObject<BottomSheetRef | null>
    updateCategory: (category: Category) => void
}

export default function CategorySheet({ sheetRef, updateCategory }: Props) {
    const { vars } = useThemes()

    return (
        <AppBottomSheet ref={sheetRef} snapPoints={SNAP_POINTS}>
            <View style={styles.container}>
                <Text accessibilityRole="header" style={[styles.title, { color: vars.textColor }]}>
                    Pick a category
                </Text>

                <CategoryOptions updateCategory={updateCategory} />
            </View>
        </AppBottomSheet>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    title: {
        fontFamily: DISPLAY_FONT,
        fontSize: 22,
        fontWeight: "800",
        letterSpacing: -0.3,
        paddingHorizontal: SPACING.l + 4,
        paddingTop: SPACING.s,
        paddingBottom: SPACING.m,
    },
})
