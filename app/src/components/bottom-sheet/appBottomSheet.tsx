import { forwardRef, ReactNode } from "react"
import DevelopmentBottomSheet from "@/components/bottom-sheet/developmentBottomSheet"
import ProductionBottomSheet from "@/components/bottom-sheet/productionBottomSheet"
import useThemes from "@/theme/useThemes"

export type BottomSheetRef = {
    /** Opens at the last snap point. */
    expand: () => void
    close: () => void
}

export type BottomSheetProps = {
    children: ReactNode
    /** Heights the sheet can have, smallest first, like "50%". Keep the list outside the component. */
    snapPoints: string[]
}

/** A sheet that starts closed and wears the app: a solid ground at every height. Open it with `useBottomSheet`. */
const AppBottomSheet = forwardRef<BottomSheetRef, BottomSheetProps>((props, ref) => {
    const { vars } = useThemes()
    const Sheet = __DEV__ ? DevelopmentBottomSheet : ProductionBottomSheet

    return <Sheet {...props} backgroundColor={vars.backgroundColor} ref={ref} />
})

AppBottomSheet.displayName = "AppBottomSheet"

export default AppBottomSheet
