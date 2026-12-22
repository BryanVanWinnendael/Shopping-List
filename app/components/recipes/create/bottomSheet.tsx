import { StyleSheet, View } from "react-native"
import { RefObject } from "react"
import Form from "@/components/recipes/create/form"
import SheetHeader from "@/components/recipes/sheetHeader"
import useThemes from "@/hooks/themes/useThemes"
import AppBottomSheet, { BottomSheetRef } from "@/components/native/bottom-sheet/appBottomSheet"

type Props = {
    sheetRef: RefObject<BottomSheetRef | null>
    onClose: () => void
}

export default function BottomSheet({ sheetRef, onClose }: Props) {
    const { vars } = useThemes()

    return (
        <AppBottomSheet
            ref={sheetRef}
            index={-1}
            snapPoints={["55%", "75%", "100%"]}
            enablePanDownToClose
            onClose={onClose}
            backgroundMode="adaptive"
            backgroundColor={vars.backgroundColor}
        >
            <View style={styles.container}>
                <SheetHeader title="Create a recipe" />

                <Form onClose={onClose} />
            </View>
        </AppBottomSheet>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
})
