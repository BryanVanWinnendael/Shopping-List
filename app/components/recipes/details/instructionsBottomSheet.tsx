import { RefObject } from "react"
import { ScrollView, StyleSheet, Text, View } from "react-native"
import AppBottomSheet, { BottomSheetRef } from "@/components/native/bottom-sheet/appBottomSheet"
import SheetHeader from "@/components/recipes/sheetHeader"
import { StepBadge } from "@/components/recipes/details/instructions"
import useThemes from "@/hooks/themes/useThemes"
import { SPACING } from "@/lib/theme"

type Props = {
    sheetRef: RefObject<BottomSheetRef | null>
    close: () => void
    instructions: string[]
}

export default function InstructionsBottomSheet({ sheetRef, close, instructions }: Props) {
    const { vars } = useThemes()

    return (
        <AppBottomSheet
            ref={sheetRef}
            index={-1}
            snapPoints={["55%", "100%"]}
            enablePanDownToClose
            onClose={close}
            backgroundMode="adaptive"
            backgroundColor={vars.backgroundColor}
        >
            <View style={styles.container}>
                <SheetHeader title="Instructions" />

                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                >
                    {instructions.map((instruction, index) => (
                        <View key={index} style={styles.step}>
                            <StepBadge number={index + 1} size={36} />

                            <Text style={[styles.instruction, { color: vars.textColor }]}>{instruction}</Text>
                        </View>
                    ))}
                </ScrollView>
            </View>
        </AppBottomSheet>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: 20,
        paddingTop: SPACING.m,
        paddingBottom: SPACING.xl,
    },
    step: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: SPACING.l,
        marginBottom: SPACING.xl,
    },
    instruction: {
        flex: 1,
        fontSize: 22,
        lineHeight: 31,
    },
})
