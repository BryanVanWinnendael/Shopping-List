import { useEffect } from "react"
import { useWindowDimensions } from "react-native"
import { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated"
import SearchBar from "@/components/searchBar"
import { BAR_PADDING_H, DOCK_SIDE, FAB_ICON_SIZE, FAB_SIZE, SEARCH_BAR_RIGHT_DOUBLE } from "@/theme/tokens"

type Props = {
    value: string
    onChange: (text: string) => void
    loading: boolean
    /** While the filter bar next to it is open, only the magnifier is left. */
    collapsed: boolean
    onExpand: () => void
}

const TIMING = { duration: 260, easing: Easing.bezier(0.23, 1, 0.32, 1) }

// Collapsed to a single FAB-sized circle on the left, clear of the expanded
// filter bar (which stops DOCK_GAP short of it). Animating width instead of the
// right offset keeps the circle exactly FAB_SIZE on every screen width.
export default function RecipeSearchBar(props: Props) {
    const { width } = useWindowDimensions()
    const reduceMotion = useReducedMotion()

    const target = props.collapsed ? FAB_SIZE : width - SEARCH_BAR_RIGHT_DOUBLE - DOCK_SIDE
    const barWidth = useSharedValue(target)

    useEffect(() => {
        barWidth.set(reduceMotion ? target : withTiming(target, TIMING))
    }, [target, barWidth, reduceMotion])

    const widthStyle = useAnimatedStyle(() => ({ width: barWidth.get() }))

    return (
        <SearchBar
            {...props}
            placeholder="Search recipes"
            style={widthStyle}
            iconSize={FAB_ICON_SIZE}
            clearSize={26}
            paddingRight={BAR_PADDING_H}
        />
    )
}
