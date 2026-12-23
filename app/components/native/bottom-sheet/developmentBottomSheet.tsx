import { forwardRef, useMemo } from "react"
import { StyleSheet, View } from "react-native"
import CommunityBottomSheet from "@expo/ui/community/bottom-sheet"
import type { BottomSheetProps, BottomSheetRef } from "./appBottomSheet"

/*
 * Development sheet (Expo Go friendly): the @expo/ui community sheet, which
 * forwards `backgroundStyle.backgroundColor` to SwiftUI's
 * `presentationBackground`. The sheet wears the app's cream ground at every
 * detent instead of system glass. Its corner radius and grabber are drawn by
 * the system; this wrapper can't change them.
 */
const DevelopmentBottomSheet = forwardRef<BottomSheetRef, BottomSheetProps>(
    (
        {
            children,
            index = -1,
            snapPoints = [],
            enablePanDownToClose = false,
            enableDynamicSizing = false,
            onClose,
            backgroundColor,
        },
        ref
    ) => {
        const backgroundStyle = useMemo(() => (backgroundColor ? { backgroundColor } : undefined), [backgroundColor])

        return (
            <CommunityBottomSheet
                ref={ref}
                index={index}
                snapPoints={snapPoints}
                enablePanDownToClose={enablePanDownToClose}
                enableDynamicSizing={enableDynamicSizing}
                onClose={onClose}
                backgroundStyle={backgroundStyle}
            >
                <View style={styles.content}>
                    <View style={styles.children}>{children}</View>
                </View>
            </CommunityBottomSheet>
        )
    }
)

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
