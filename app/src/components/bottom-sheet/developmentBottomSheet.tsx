import { forwardRef, Ref, useMemo } from "react"
import { StyleSheet, View } from "react-native"
import CommunityBottomSheet, { BottomSheetMethods } from "@expo/ui/community/bottom-sheet"
import type { BottomSheetProps, BottomSheetRef } from "@/components/bottom-sheet/appBottomSheet"

type Props = BottomSheetProps & { backgroundColor: string }

/*
 * Development sheet (Expo Go friendly): the @expo/ui community sheet, which
 * forwards `backgroundStyle.backgroundColor` to SwiftUI's
 * `presentationBackground`. The sheet wears the app's cream ground at every
 * detent instead of system glass. Its corner radius and grabber are drawn by
 * the system; this wrapper can't change them.
 */
const DevelopmentBottomSheet = forwardRef<BottomSheetRef, Props>(({ children, snapPoints, backgroundColor }, ref) => {
    const backgroundStyle = useMemo(() => ({ backgroundColor }), [backgroundColor])

    return (
        <CommunityBottomSheet
            ref={ref as Ref<BottomSheetMethods>}
            index={-1}
            snapPoints={snapPoints}
            enablePanDownToClose
            enableDynamicSizing={false}
            backgroundStyle={backgroundStyle}
        >
            <View style={styles.content}>
                <View style={styles.children}>{children}</View>
            </View>
        </CommunityBottomSheet>
    )
})

DevelopmentBottomSheet.displayName = "DevelopmentBottomSheet"

const styles = StyleSheet.create({
    content: {
        flex: 1,
    },
    children: {
        flex: 1,
        paddingTop: 12,
    },
})

export default DevelopmentBottomSheet
