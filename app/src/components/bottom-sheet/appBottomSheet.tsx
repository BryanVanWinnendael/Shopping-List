import { forwardRef, ReactNode, useImperativeHandle, useMemo, useState } from "react"
import { StyleSheet, View } from "react-native"
import { isRunningInExpoGo } from "expo"
import { BottomSheet, Button, Group, Host, RNHostView } from "@expo/ui/swift-ui"
import {
    presentationBackground,
    presentationCornerRadius,
    PresentationDetent,
    presentationDetents,
    presentationDragIndicator,
} from "@expo/ui/swift-ui/modifiers"
import { VisibleContext } from "@/components/visibleContext"
import { useSheetBackdrop } from "@/components/bottom-sheet/sheetBackdrop"
import { BORDER_RADIUS_XL } from "@/theme/tokens"
import useThemes from "@/theme/useThemes"

export type BottomSheetRef = {
    /** Opens at the last snap point. */
    expand: () => void
    close: () => void
}

type Props = {
    children: ReactNode
    /** Heights the sheet can have, smallest first, like "50%". Keep the list outside the component. */
    snapPoints: string[]
}

// Expo Go can be older than the app, and not know this one yet.
const CORNERS = isRunningInExpoGo() ? [] : [presentationCornerRadius(BORDER_RADIUS_XL)]

const toFraction = (snapPoint: string) => parseFloat(snapPoint) / 100

/** A sheet that starts closed and wears the app: a solid ground at every height. Open it with `useBottomSheet`. */
const AppBottomSheet = forwardRef<BottomSheetRef, Props>(({ children, snapPoints }, ref) => {
    const { backgroundColor } = useThemes().vars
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
            ...CORNERS,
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

AppBottomSheet.displayName = "AppBottomSheet"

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

export default AppBottomSheet
