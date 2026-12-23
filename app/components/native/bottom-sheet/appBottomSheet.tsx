import { forwardRef, ReactNode } from "react"
import DevelopmentBottomSheet from "@/components/native/bottom-sheet/developmentBottomSheet"
import ProductionBottomSheet from "@/components/native/bottom-sheet/productionBottomSheet"
import useThemes from "@/hooks/themes/useThemes"

export type BottomSheetRef = {
    close: () => void
    collapse: () => void
    dismiss: () => void
    expand: () => void
    forceClose: () => void
    present: () => void
    snapToIndex: (index: number) => void
    snapToPosition: (position: string | number) => void
}

export type BottomSheetProps = {
    children: ReactNode
    index?: number
    snapPoints?: (string | number)[]
    enablePanDownToClose?: boolean
    enableDynamicSizing?: boolean
    onClose?: () => void
    /**
     * Kept for API compatibility with the liquid-glass sheets. Every sheet now
     * wears the app: a solid cream background at every detent.
     */
    backgroundMode?: "default" | "adaptive"
    backgroundColor?: string
}

const AppBottomSheet = forwardRef<BottomSheetRef, BottomSheetProps>((props, ref) => {
    const { vars } = useThemes()

    // Sheets sit on the same cream ground as the screens.
    const bottomSheetBackgroundColor = props.backgroundColor ?? vars.backgroundColor

    const bottomSheetProps: BottomSheetProps = {
        ...props,
        backgroundColor: bottomSheetBackgroundColor,
    }

    if (__DEV__) {
        return <DevelopmentBottomSheet {...bottomSheetProps} ref={ref} />
    }

    return <ProductionBottomSheet {...bottomSheetProps} ref={ref} />
})

AppBottomSheet.displayName = "AppBottomSheet"

export default AppBottomSheet
