import { useSafeAreaInsets } from "react-native-safe-area-context"
import { HEADER_ROW_HEIGHT, HEADER_ROW_TOP } from "@/lib/constants"
import { SPACING } from "@/lib/theme"

/**
 * Top spacing that puts a screen's content `gap` below the floating header.
 * Follows the safe area like the header itself does, so the gap is the same on
 * every device. Lists whose rows carry their own top margin pass a smaller gap.
 */
export default function useHeaderInset(gap: number = SPACING.m) {
    const insets = useSafeAreaInsets()
    return insets.top + HEADER_ROW_TOP + HEADER_ROW_HEIGHT + gap
}
