import type { ReactNode } from "react"
import { StyleSheet, Text, View } from "react-native"
import useThemes from "@/hooks/themes/useThemes"

type Props = {
    title: string
    children: ReactNode
}

// iOS inset-grouped section: small uppercase header above the cells.
export default function Section({ title, children }: Props) {
    const { vars } = useThemes()

    return (
        <View style={styles.section}>
            <Text style={[styles.heading, { color: vars.secondaryTextColor }]}>{title.toUpperCase()}</Text>

            <View style={styles.children}>{children}</View>
        </View>
    )
}

const styles = StyleSheet.create({
    section: {
        marginBottom: 32,
    },
    heading: {
        marginHorizontal: 32,
        marginBottom: 8,
        fontSize: 13,
        fontWeight: "400",
    },
    children: {
        gap: 12,
    },
})
