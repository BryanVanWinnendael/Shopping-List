import { useState } from "react"
import { StyleSheet, Text, View } from "react-native"
import { ChevronDown, ChevronUp, SquarePen } from "lucide-react-native"
import { PressableScale } from "pressto"
import Mascot from "@/components/mascot"
import { MascotMood } from "@/components/mascotArt"
import useThemes from "@/theme/useThemes"
import UsagePanel, { useUsageSummary } from "@/features/assistant/components/usagePanel"
import { DISPLAY_FONT, SPACING } from "@/theme/tokens"
import { AIProvider } from "@/features/assistant/types"

const PROVIDER_LABELS: Record<AIProvider, string> = {
    cloud: "Cloud AI",
    "built-in": "Built-in AI",
    disabled: "AI",
}

type HeaderProps = {
    mood: MascotMood
    provider: AIProvider
    /** Left out while there is no conversation. */
    newChat?: () => void
    disabled: boolean
}

export default function ChatHeader({ mood, provider, newChat, disabled }: HeaderProps) {
    const { vars } = useThemes()

    // Short usage line in the header; tap it for the full overview.
    const showsUsage = provider === "cloud"
    const usageSummary = useUsageSummary(showsUsage)
    const [usageOpen, setUsageOpen] = useState(false)

    return (
        <>
            <View style={[styles.header, { backgroundColor: vars.backgroundColor }]}>
                <Mascot mood={mood} size={56} ground={false} />

                <View style={styles.titleGroup}>
                    <Text accessibilityRole="header" style={[styles.title, { color: vars.textColor }]}>
                        Assistant
                    </Text>
                    {showsUsage ? (
                        <PressableScale
                            onPress={() => setUsageOpen((open) => !open)}
                            accessibilityRole="button"
                            accessibilityLabel={`AI usage${usageSummary ? `: ${usageSummary}` : ""}`}
                            accessibilityState={{ expanded: usageOpen }}
                            hitSlop={6}
                            style={styles.contextButton}
                        >
                            <Text style={[styles.context, { color: vars.secondaryTextColor }]} numberOfLines={1}>
                                {usageSummary || "AI usage"}
                            </Text>
                            {usageOpen ? (
                                <ChevronUp size={14} color={vars.secondaryTextColor} strokeWidth={2.4} />
                            ) : (
                                <ChevronDown size={14} color={vars.secondaryTextColor} strokeWidth={2.4} />
                            )}
                        </PressableScale>
                    ) : (
                        <Text style={[styles.context, { color: vars.secondaryTextColor }]} numberOfLines={1}>
                            {PROVIDER_LABELS[provider]}
                        </Text>
                    )}
                </View>

                {newChat && (
                    <PressableScale
                        onPress={newChat}
                        enabled={!disabled}
                        accessibilityRole="button"
                        accessibilityLabel="New chat"
                        hitSlop={8}
                        style={[styles.newChat, { backgroundColor: vars.accentSoftColor }]}
                    >
                        <SquarePen size={18} color={vars.accentColor} strokeWidth={2.2} />
                    </PressableScale>
                )}
            </View>

            {showsUsage && usageOpen && (
                <View style={[styles.usageCard, { backgroundColor: vars.surfaceColor }, vars.cardShadow]}>
                    <UsagePanel />
                </View>
            )}
        </>
    )
}

const styles = StyleSheet.create({
    // A plain cream header: the mascot, a rounded title and the provider line.
    header: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        paddingHorizontal: 20,
        paddingBottom: SPACING.m,
    },
    titleGroup: {
        flex: 1,
    },
    title: {
        fontFamily: DISPLAY_FONT,
        fontSize: 24,
        fontWeight: "800",
        letterSpacing: -0.4,
    },
    context: {
        fontSize: 13,
        fontWeight: "500",
        marginTop: 1,
    },
    contextButton: {
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "flex-start",
        gap: 3,
        marginTop: 1,
    },
    usageCard: {
        marginHorizontal: 16,
        marginBottom: SPACING.m,
        padding: SPACING.l,
        borderRadius: 22,
        borderCurve: "continuous",
    },
    newChat: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: "center",
        justifyContent: "center",
    },
})
