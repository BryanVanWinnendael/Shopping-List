import { useEffect } from "react"
import { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated"
import SearchBar from "@/components/searchBar"
import { STYLE_BUTTON_WIDTH } from "@/features/online-recipes/components/styleButton"
import { DOCK_GAP, DOCK_SIDE, SEARCH_BAR_RIGHT } from "@/theme/tokens"

type Props = {
    value: string
    onChange: (text: string) => void
    loading: boolean
    focused: boolean
    onFocus: () => void
    onBlur: () => void
}

const RIGHT = DOCK_SIDE + STYLE_BUTTON_WIDTH + DOCK_GAP
const TIMING = { duration: 250, easing: Easing.bezier(0.23, 1, 0.32, 1) }

/** Grows while it is focused, because the style button shrinks then. */
export default function OnlineRecipeSearchBar({ focused, ...props }: Props) {
    const target = focused ? SEARCH_BAR_RIGHT : RIGHT
    const right = useSharedValue(target)

    useEffect(() => {
        right.set(withTiming(target, TIMING))
    }, [target, right])

    const rightStyle = useAnimatedStyle(() => ({ right: right.get() }))

    return <SearchBar {...props} placeholder="Search recipes" style={rightStyle} />
}
