import { useState } from "react"
import { StyleSheet, Text, View } from "react-native"
import Animated, {
    Easing,
    useAnimatedStyle,
    useReducedMotion,
    useSharedValue,
    withTiming,
} from "react-native-reanimated"
import { ChevronDown } from "lucide-react-native"
import { PressableScale } from "pressto"
import { useRecipesStore } from "@/stores/useRecipesStore"
import useThemes from "@/hooks/themes/useThemes"
import useRecipesCountries from "@/hooks/recipes/useRecipesCountries"
import { Chip } from "@/components/ui"
import { BORDER_RADIUS_M, SPACING } from "@/lib/theme"

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1)

export default function CountriesFilter() {
    const { vars } = useThemes()
    const { states, actions } = useRecipesCountries()
    const { setActiveFilter, activeFilter } = useRecipesStore()
    const reduceMotion = useReducedMotion()
    const animation = useSharedValue(0)
    const contentHeight = useSharedValue(0)

    const [open, setOpen] = useState(false)

    const toggleDropdown = async () => {
        if (!open) await actions.fetchCountries()

        setOpen((prev) => !prev)
        const target = open ? 0 : 1
        animation.set(reduceMotion ? target : withTiming(target, { duration: 240, easing: EASE_OUT }))
    }

    const animatedStyle = useAnimatedStyle(() => ({
        height: animation.get() * contentHeight.get(),
        opacity: animation.get(),
    }))

    const chevronStyle = useAnimatedStyle(() => ({
        transform: [{ rotate: `${animation.get() * 180}deg` }],
    }))

    const handleSelect = async (country: string) => {
        await setActiveFilter({ ...activeFilter, country })
        toggleDropdown()
    }

    return (
        <View style={styles.container}>
            <PressableScale
                style={[styles.selector, { backgroundColor: vars.secondaryBackgroundColor }]}
                onPress={toggleDropdown}
                accessibilityRole="button"
                accessibilityLabel={`Country: ${activeFilter.country || "Any"}`}
                accessibilityState={{ expanded: open }}
            >
                <Text style={[styles.selectorText, { color: vars.textColor }]}>{activeFilter.country || "Any"}</Text>
                <Animated.View style={chevronStyle}>
                    <ChevronDown size={18} strokeWidth={2.3} color={vars.secondaryTextColor} />
                </Animated.View>
            </PressableScale>

            <Animated.View style={[styles.dropdown, animatedStyle]}>
                <View style={styles.chips} onLayout={(event) => contentHeight.set(event.nativeEvent.layout.height)}>
                    {states.countries.map((country) => (
                        <Chip
                            key={country}
                            label={country}
                            active={(activeFilter.country || "Any") === country}
                            onPress={() => handleSelect(country)}
                        />
                    ))}
                </View>
            </Animated.View>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        width: "100%",
        position: "relative",
    },
    selector: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingHorizontal: 16,
        height: 48,
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
    },
    selectorText: {
        fontSize: 16,
    },
    dropdown: {
        overflow: "hidden",
    },
    chips: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: SPACING.s,
        paddingTop: SPACING.m,
    },
})
