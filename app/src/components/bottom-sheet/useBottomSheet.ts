import { useMemo, useRef } from "react"
import { BottomSheetRef } from "@/components/bottom-sheet/appBottomSheet"

/** Pass `sheetRef` to the sheet; `open` and `close` keep the same identity. */
export function useBottomSheet() {
    const sheetRef = useRef<BottomSheetRef>(null)

    return useMemo(
        () => ({
            sheetRef,
            open: () => sheetRef.current?.expand(),
            close: () => sheetRef.current?.close(),
        }),
        []
    )
}
