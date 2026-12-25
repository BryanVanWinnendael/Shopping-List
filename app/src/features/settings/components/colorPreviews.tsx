import { StyleSheet, Text, View } from "react-native"
import Animated, { SharedValue, useAnimatedStyle, useDerivedValue } from "react-native-reanimated"
import CategoryIcon from "@/features/categories/components/categoryIcon"
import useThemes from "@/theme/useThemes"
import { onColor } from "@/theme/color"
import { buildCustomPalette, withThemeColor } from "@/theme/customTheme"
import {
    BORDER_RADIUS_FULL,
    BORDER_RADIUS_L,
    DEFAULT_ACOLOR,
    DISPLAY_FONT,
    GARDEN_GREEN_DARK,
    SPACING,
} from "@/theme/tokens"

type Props = {
    color: SharedValue<string>
}

/** The accent on the three things it colors most: a button, a chip and a switch. */
export function AccentPreview({ color }: Props) {
    const { vars, isLight, customTheme } = useThemes()

    // The accent as the app shows it, see useThemes: custom themes keep it readable,
    // dark appearances show the default green as its lighter sibling.
    const accent = useDerivedValue(() => {
        const hex = color.get()
        if (customTheme) return buildCustomPalette(withThemeColor(customTheme, "accent", hex)).accent
        return !isLight && hex === DEFAULT_ACOLOR ? GARDEN_GREEN_DARK : hex
    }, [customTheme, isLight])

    const fillStyle = useAnimatedStyle(() => ({ backgroundColor: accent.get() }))
    const onFillStyle = useAnimatedStyle(() => ({ color: onColor(accent.get()) }))
    const textStyle = useAnimatedStyle(() => ({ color: accent.get() }))

    return (
        <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[styles.card, { backgroundColor: vars.surfaceColor }, vars.cardShadow]}
        >
            <Animated.View style={[styles.button, fillStyle]}>
                <Animated.Text style={[styles.label, onFillStyle]}>Add to list</Animated.Text>
            </Animated.View>

            <View style={styles.chip}>
                <Animated.View style={[styles.chipFill, fillStyle]} />
                <Animated.Text style={[styles.label, textStyle]}>Selected</Animated.Text>
            </View>

            <Animated.View style={[styles.switch, fillStyle]}>
                <View style={styles.switchThumb} />
            </Animated.View>
        </View>
    )
}

/** A product as it looks in the list, with the person's name in the color. */
export function UserPreview({ color, user }: Props & { user: string }) {
    const { vars } = useThemes()

    const textStyle = useAnimatedStyle(() => ({ color: color.get() }))

    return (
        <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[styles.card, styles.product, { backgroundColor: vars.surfaceColor }, vars.cardShadow]}
        >
            <CategoryIcon category="remaining" />

            <View style={styles.productText}>
                <Text
                    numberOfLines={1}
                    style={[styles.productName, { fontSize: vars.textSize, color: vars.textColor }]}
                >
                    Tomatoes
                </Text>
                <Animated.Text numberOfLines={1} style={[styles.addedBy, { fontSize: vars.labelSize }, textStyle]}>
                    added by {user}
                </Animated.Text>
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    card: {
        minHeight: 72,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: SPACING.s,
        padding: SPACING.m,
        borderRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
    },
    button: {
        height: 40,
        justifyContent: "center",
        paddingHorizontal: SPACING.l,
        borderRadius: BORDER_RADIUS_FULL,
    },
    chip: {
        height: 40,
        justifyContent: "center",
        paddingHorizontal: SPACING.m,
    },
    chipFill: {
        ...StyleSheet.absoluteFill,
        borderRadius: BORDER_RADIUS_FULL,
        opacity: 0.14,
    },
    label: {
        fontFamily: DISPLAY_FONT,
        fontSize: 15,
        fontWeight: "700",
    },
    switch: {
        width: 51,
        height: 31,
        padding: 2,
        alignItems: "flex-end",
        borderRadius: BORDER_RADIUS_FULL,
    },
    switchThumb: {
        width: 27,
        height: 27,
        borderRadius: BORDER_RADIUS_FULL,
        backgroundColor: "#FFFFFF",
    },
    product: {
        justifyContent: "flex-start",
        gap: SPACING.m,
        paddingRight: SPACING.l,
    },
    productText: {
        flex: 1,
        minWidth: 0,
        gap: 3,
    },
    productName: {
        fontFamily: DISPLAY_FONT,
        fontWeight: "600",
    },
    addedBy: {
        fontWeight: "500",
    },
})
