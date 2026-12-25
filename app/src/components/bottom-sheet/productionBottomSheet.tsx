import { forwardRef, useImperativeHandle, useMemo, useState } from "react"
import { StyleSheet, View } from "react-native"
import { BottomSheet, Button, Group, Host, RNHostView } from "@expo/ui/swift-ui"
import {
    presentationBackground,
    presentationCornerRadius,
    PresentationDetent,
    presentationDetents,
    presentationDragIndicator,
} from "@expo/ui/swift-ui/modifiers"
import type { BottomSheetProps, BottomSheetRef } from "@/components/bottom-sheet/appBottomSheet"
import { VisibleContext } from "@/components/visibleContext"
import { useSheetBackdrop } from "@/components/bottom-sheet/sheetBackdrop"
import { BORDER_RADIUS_XL } from "@/theme/tokens"

type Props = BottomSheetProps & { backgroundColor: string }

const toFraction = (snapPoint: string) => parseFloat(snapPoint) / 100

const ProductionBottomSheet = forwardRef<BottomSheetRef, Props>(({ children, snapPoints, backgroundColor }, ref) => {
    const [isPresented, setIsPresented] = useState(false)
    const [index, setIndex] = useState(0)
    useSheetBackdrop(isPresented)

    const detents = useMemo(() => snapPoints.map((point) => ({ fraction: toFraction(point) })), [snapPoints])
    const lastIndex = detents.length - 1
    const selected = detents[Math.min(index, lastIndex)]

    // The sheet wears the app at every detent: the cream ground (painted
    // over the whole sheet chrome, grabber strip and home-indicator inset
    // included) and the 32pt sheet corners, instead of system glass.
    const modifiers = useMemo(() => {
        const onSelectionChange = (detent: PresentationDetent) => {
            if (typeof detent !== "object" || !("fraction" in detent)) return
            const next = detents.findIndex(({ fraction }) => fraction === detent.fraction)
            if (next >= 0) setIndex(next)
        }

        return [
            presentationDetents(detents, { selection: selected, onSelectionChange }),
            presentationDragIndicator("visible"),
            presentationCornerRadius(BORDER_RADIUS_XL),
            presentationBackground(backgroundColor),
        ]
    }, [detents, selected, backgroundColor])

    useImperativeHandle(
        ref,
        () => ({
            close: () => setIsPresented(false),
            expand: () => {
                setIndex(lastIndex)
                setIsPresented(true)
            },
        }),
        [lastIndex]
    )

    return (
        <Host style={styles.host}>
            <BottomSheet
                isPresented={isPresented}
                onIsPresentedChange={setIsPresented}
                anchor={<Button label="" onPress={() => {}} />}
            >
                <Group modifiers={modifiers}>
                    <RNHostView>
                        <View style={styles.content}>
                            <View style={styles.children}>
                                <VisibleContext.Provider value={isPresented}>{children}</VisibleContext.Provider>
                            </View>
                        </View>
                    </RNHostView>
                </Group>
            </BottomSheet>
        </Host>
    )
})

ProductionBottomSheet.displayName = "ProductionBottomSheet"

const styles = StyleSheet.create({
    host: {
        position: "absolute",
        width: 0,
        height: 0,
    },
    content: {
        flex: 1,
    },
    children: {
        flex: 1,
        paddingTop: 12,
    },
})

export default ProductionBottomSheet
