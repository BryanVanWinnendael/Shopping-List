import { RefObject } from "react"
import { StyleSheet, Text, View } from "react-native"
import AppBottomSheet, { BottomSheetRef } from "@/components/native/bottom-sheet/appBottomSheet"
import UpdateCategoryList from "@/components/products-list/categories/updateCategoryList"
import useThemes from "@/hooks/themes/useThemes"
import { Category } from "@/types/generated/models/category"
import { DISPLAY_FONT, SPACING } from "@/lib/theme"

type Props = {
    bottomSheetRef: RefObject<BottomSheetRef | null>
    updateCategory: (category: Category) => void
    close: () => void
}

export default function BottomSheet({ bottomSheetRef, updateCategory, close }: Props) {
    const { vars } = useThemes()

    return (
        <AppBottomSheet
            ref={bottomSheetRef}
            index={-1}
            snapPoints={["45%", "70%"]}
            enablePanDownToClose
            onClose={close}
            backgroundMode="adaptive"
        >
            <View style={styles.container}>
                <Text accessibilityRole="header" style={[styles.title, { color: vars.textColor }]}>
                    Pick a category
                </Text>

                <UpdateCategoryList updateCategory={updateCategory} />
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
