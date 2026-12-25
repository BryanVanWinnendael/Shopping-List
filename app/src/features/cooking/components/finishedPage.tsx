import { StyleSheet, Text, View } from "react-native"
import Mascot from "@/components/mascot"
import { DisplayText } from "@/components/ui"
import { SPACING } from "@/theme/tokens"
import useThemes from "@/theme/useThemes"

export default function FinishedPage({ title, width }: { title: string; width: number }) {
    const { vars } = useThemes()

    return (
        <View style={[styles.page, { width }]}>
            <Mascot mood="cheer" size={160} />
            <DisplayText style={styles.title}>Enjoy your meal!</DisplayText>
            <Text style={[styles.text, { color: vars.secondaryTextColor }]}>{title} is ready.</Text>
        </View>
    )
}

const styles = StyleSheet.create({
    page: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: SPACING.xl,
    },
    title: {
        marginTop: SPACING.xl,
        fontSize: 30,
        fontWeight: "800",
        textAlign: "center",
    },
    text: {
        marginTop: SPACING.s,
        fontSize: 17,
        lineHeight: 24,
        textAlign: "center",
    },
})
