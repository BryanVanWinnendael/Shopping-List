import { StyleSheet, Text, View } from "react-native"
import CustomSwitch from "@/components/customSwitch"
import useThemes from "@/theme/useThemes"
import { ROW_DIVIDER_INSET } from "@/features/settings/components/row"
import { SPACING } from "@/theme/tokens"

type Props = {
    label: string
    description?: string
    value: boolean
    onToggle: () => void
}

// A nested toggle under a parent row: no badge, text aligned with the parent's title.
export default function NotificationRow({ label, description, value, onToggle }: Props) {
    const { vars } = useThemes()

    return (
        <View style={styles.row}>
            <View style={styles.textBlock}>
                <Text style={[styles.title, { color: vars.textColor }]}>{label}</Text>

                {description && (
                    <Text style={[styles.description, { color: vars.secondaryTextColor }]}>{description}</Text>
                )}
            </View>

            <CustomSwitch value={value} onChange={onToggle} />
        </View>
    )
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        paddingLeft: ROW_DIVIDER_INSET,
        paddingRight: SPACING.l,
        paddingVertical: SPACING.m,
    },
    textBlock: {
        flex: 1,
    },
    title: {
        fontSize: 16,
        fontWeight: "500",
    },
    description: {
        fontSize: 13,
        lineHeight: 18,
        marginTop: 2,
    },
})
