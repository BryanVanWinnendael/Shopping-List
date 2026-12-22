import { StyleSheet, Text, View } from "react-native"
import { ReactNode } from "react"
import useThemes from "@/hooks/themes/useThemes"
import { SPACING } from "@/lib/theme"

export type Props = {
    label: string
    children: ReactNode
}

export default function Field({ label, children }: Props) {
    const { vars } = useThemes()

    return (
        <View>
            <Text style={[styles.label, { color: vars.textColor }]}>{label}</Text>
            {children}
        </View>
    )
}

const styles = StyleSheet.create({
    label: {
        fontSize: 15,
        fontWeight: "600",
        marginBottom: SPACING.s,
    },
})
