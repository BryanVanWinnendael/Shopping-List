import { ReactNode } from "react"
import { StyleSheet, View } from "react-native"
import { DisplayText } from "@/components/ui"
import { SPACING } from "@/theme/tokens"

/** Rounded title at the top of every recipe bottom sheet, with an optional action on the right. */
export default function SheetHeader({ title, right }: { title: string; right?: ReactNode }) {
    return (
        <View style={styles.header}>
            <DisplayText style={styles.title} numberOfLines={1}>
                {title}
            </DisplayText>
            {right}
        </View>
    )
}

const styles = StyleSheet.create({
    header: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: SPACING.m,
        minHeight: 44,
        paddingHorizontal: 20,
        paddingTop: SPACING.s,
        paddingBottom: SPACING.s,
    },
    title: {
        flex: 1,
        fontSize: 24,
        fontWeight: "800",
        letterSpacing: -0.4,
    },
})
