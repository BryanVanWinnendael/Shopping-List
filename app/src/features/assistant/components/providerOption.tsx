import { memo, ReactNode } from "react"
import { StyleSheet, Text, View } from "react-native"
import { PressableScale } from "pressto"
import { CircleCheck, LucideIcon } from "lucide-react-native"
import { TintBadge } from "@/components/ui"
import useThemes from "@/theme/useThemes"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_L, DISPLAY_FONT } from "@/theme/tokens"
import { TintKey } from "@/theme/palettes"

type Props = {
    title: string
    description: string
    badge?: string
    selected: boolean
    disabled?: boolean
    onPress: () => void | Promise<void>
    children?: ReactNode
    /** Optional icon shown on a tinted badge at the start of the card. */
    Icon?: LucideIcon
    /** Tint for the icon badge; lilac is the assistant's tint. */
    tint?: TintKey
}

function ProviderOption({
    title,
    description,
    badge,
    selected,
    disabled = false,
    onPress,
    children,
    Icon,
    tint = "lilac",
}: Props) {
    const { vars } = useThemes()

    return (
        <PressableScale
            onPress={onPress}
            enabled={!disabled}
            accessibilityRole="button"
            accessibilityState={{ selected, disabled }}
            style={[
                styles.container,
                { backgroundColor: selected ? vars.accentSoftColor : vars.surfaceColor, opacity: disabled ? 0.5 : 1 },
                !selected && vars.cardShadow,
            ]}
        >
            <View style={styles.content}>
                {Icon ? <TintBadge Icon={Icon} tint={tint} size={44} /> : null}

                <View style={styles.textContainer}>
                    <View style={styles.titleRow}>
                        <Text style={[styles.title, { color: vars.textColor }]}>{title}</Text>

                        {!!badge && (
                            <View
                                style={[
                                    styles.badge,
                                    {
                                        backgroundColor: disabled
                                            ? vars.secondaryBackgroundColor
                                            : selected
                                              ? vars.surfaceColor
                                              : vars.accentSoftColor,
                                    },
                                ]}
                            >
                                <Text
                                    style={[
                                        styles.badgeText,
                                        { color: disabled ? vars.secondaryTextColor : vars.accentColor },
                                    ]}
                                >
                                    {badge}
                                </Text>
                            </View>
                        )}
                    </View>

                    <Text style={[styles.description, { color: vars.secondaryTextColor }]}>{description}</Text>

                    {disabled && (
                        <Text style={[styles.unavailableText, { color: vars.secondaryTextColor }]}>
                            Not available on this device
                        </Text>
                    )}
                </View>

                {selected && <CircleCheck size={22} color={vars.accentColor} strokeWidth={2.3} />}

                {children}
            </View>
        </PressableScale>
    )
}

export default memo(ProviderOption)

const styles = StyleSheet.create({
    container: {
        borderRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
        padding: 16,
    },
    content: {
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
    },
    textContainer: {
        flex: 1,
    },
    titleRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        marginBottom: 4,
    },
    title: {
        fontFamily: DISPLAY_FONT,
        fontSize: 17,
        fontWeight: "700",
    },
    description: {
        fontSize: 14,
        lineHeight: 20,
    },
    unavailableText: {
        fontSize: 13,
        lineHeight: 18,
        marginTop: 6,
        fontWeight: "500",
    },
    badge: {
        paddingHorizontal: 9,
        paddingVertical: 3,
        borderRadius: BORDER_RADIUS_FULL,
    },
    badgeText: {
        fontSize: 12,
        fontWeight: "700",
    },
})
