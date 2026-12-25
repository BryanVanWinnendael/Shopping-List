import { ActivityIndicator, StyleProp, StyleSheet, View, ViewStyle } from "react-native"
import { LucideIcon } from "lucide-react-native"
import { PressableScale } from "pressto"
import CountBadge from "@/components/countBadge"
import LiquidGlassView from "@/components/liquidGlassView"
import { BORDER_RADIUS_FULL, DOCK_BOTTOM, DOCK_SIDE, FAB_SIZE } from "@/theme/tokens"
import useThemes from "@/theme/useThemes"

type Props = {
    Icon: LucideIcon
    label: string
    onPress: () => void
    /** "accent" is for the main action of the screen. */
    tone?: "surface" | "accent" | "danger"
    /** Shown on a badge, e.g. how many filters are on. */
    count?: number
    loading?: boolean
    /** Moves it away from its place at the bottom right. */
    style?: StyleProp<ViewStyle>
}

const ICONS = {
    surface: { size: 20, strokeWidth: 2.2 },
    accent: { size: 24, strokeWidth: 2.6 },
    danger: { size: 22, strokeWidth: 2.3 },
}

/** The round button at the bottom right of a screen. Goes inside a `KeyboardDock`. */
export default function FloatingButton({
    Icon,
    label,
    onPress,
    tone = "surface",
    count = 0,
    loading = false,
    style,
}: Props) {
    const { vars } = useThemes()
    const color = { surface: vars.textColor, accent: vars.onAccentColor, danger: vars.dangerColor }[tone]

    return (
        <View style={[styles.container, style]}>
            <LiquidGlassView style={styles.surface} tintColor={tone === "accent" ? vars.accentColor : undefined}>
                <PressableScale
                    enabled={!loading}
                    onPress={onPress}
                    accessibilityRole="button"
                    accessibilityLabel={count ? `${label}, ${count} active` : label}
                    accessibilityState={{ busy: loading, disabled: loading }}
                    style={styles.button}
                >
                    {loading ? <ActivityIndicator color={color} /> : <Icon {...ICONS[tone]} color={color} />}
                </PressableScale>
            </LiquidGlassView>

            <CountBadge count={count} borderColor={vars.surfaceColor} />
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        position: "absolute",
        bottom: DOCK_BOTTOM,
        right: DOCK_SIDE,
        zIndex: 1,
    },
    surface: {
        width: FAB_SIZE,
        height: FAB_SIZE,
        borderRadius: BORDER_RADIUS_FULL,
    },
    button: {
        width: FAB_SIZE,
        height: FAB_SIZE,
        borderRadius: BORDER_RADIUS_FULL,
        alignItems: "center",
        justifyContent: "center",
    },
})
