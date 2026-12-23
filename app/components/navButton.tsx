import { StyleSheet, View } from "react-native"
import { PressableScale } from "pressto"
import useThemes from "@/hooks/themes/useThemes"
import LiquidGlassView from "@/components/native/liquidGlassView"

type Props = {
    open: () => void
}

const SIZE = 48

/** Round menu button: two rounded bars, the lower one shorter, on a floating surface. */
export default function NavButton({ open }: Props) {
    const { vars } = useThemes()

    return (
        <PressableScale onPress={open} hitSlop={6} accessibilityRole="button" accessibilityLabel="Open menu">
            <LiquidGlassView style={styles.button}>
                <View style={[styles.bar, styles.long, { backgroundColor: vars.textColor }]} />
                <View style={[styles.bar, styles.short, { backgroundColor: vars.textColor }]} />
            </LiquidGlassView>
        </PressableScale>
    )
}

const styles = StyleSheet.create({
    button: {
        width: SIZE,
        height: SIZE,
        borderRadius: SIZE / 2,
        alignItems: "center",
        justifyContent: "center",
        gap: 5,
    },
    bar: {
        height: 2.6,
        borderRadius: 2,
    },
    long: {
        width: 18,
        marginLeft: 0,
    },
    short: {
        width: 11,
        marginRight: 7,
    },
})
