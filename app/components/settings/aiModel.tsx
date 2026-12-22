import { useEffect, useState } from "react"
import { StyleSheet, Text, View } from "react-native"
import { Bot, Cloud, Cpu, LucideIcon } from "lucide-react-native"
import Accordion from "@/components/accordion"
import CustomSwitch from "@/components/customSwitch"
import { TintBadge } from "@/components/ui"
import { SettingsRow } from "@/components/settings/row"
import useThemes, { TintKey } from "@/hooks/themes/useThemes"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_M, DISPLAY_FONT, SPACING } from "@/lib/theme"
import { AIProvider } from "@/types/ai"
import { useAiContextStore } from "@/stores/useAiContextStore"
import { supportsOnDeviceAI } from "@/lib/ai/settings"
import { CLOUD_PROVIDERS } from "@/lib/ai/cloudProviders"
import { formatTokens, loadTokenUsage, useTokenUsage } from "@/lib/ai/usage"

const getProviderLabel = (provider: AIProvider | null) => {
    switch (provider) {
        case "cloud":
            return "Cloud AI"

        case "built-in":
            return "Built-in AI"

        case "disabled":
            return "Disabled"

        default:
            return "No model"
    }
}

export default function AiModel() {
    const { vars } = useThemes()
    const { provider, setProvider } = useAiContextStore()

    const [supportsBuiltInAI, setSupportsBuiltInAI] = useState(false)
    const [checkingBuiltInSupport, setCheckingBuiltInSupport] = useState(true)

    const aiEnabled = provider !== "disabled"
    const expanded = provider !== "disabled"

    useEffect(() => {
        let mounted = true

        const initialize = async () => {
            try {
                const supported = await supportsOnDeviceAI()

                if (mounted) {
                    setSupportsBuiltInAI(supported)
                }
            } catch (error) {
                if (mounted) {
                    setSupportsBuiltInAI(false)
                }
            } finally {
                if (mounted) {
                    setCheckingBuiltInSupport(false)
                }
            }
        }

        initialize()
        loadTokenUsage()

        return () => {
            mounted = false
        }
    }, [])

    const handleToggle = async () => {
        if (aiEnabled) {
            await setProvider("disabled")
            return
        }

        await setProvider(null)
    }

    const handleSelectProvider = async (selectedProvider: AIProvider, enabled: boolean) => {
        if (enabled === (provider === selectedProvider)) {
            return
        }

        if (enabled) {
            await setProvider(selectedProvider)
        } else {
            await setProvider(null)
        }
    }

    const builtInDescription = checkingBuiltInSupport
        ? "Checking device support..."
        : supportsBuiltInAI
          ? "Use the AI model provided by the device."
          : "Built-in AI is not supported on this device."

    // Name the providers we can actually reach, so the row reflects reality
    // rather than assuming every service is wired up.
    const hasCloudKey = CLOUD_PROVIDERS.some((entry) => entry.apiKey)
    const cloudDescription = hasCloudKey
        ? "Free cloud AI with automatic fallback when one is busy."
        : "No cloud provider key found."

    return (
        <SettingsRow
            Icon={Bot}
            tint="lilac"
            title="AI assistant"
            subtitle={
                provider === "disabled"
                    ? "AI features are off"
                    : provider
                      ? `Using ${getProviderLabel(provider)}`
                      : "Choose an AI"
            }
            right={<CustomSwitch value={aiEnabled} onChange={handleToggle} />}
        >
            <Accordion expanded={expanded} contentStyle={styles.accordionContent}>
                <View style={styles.settingsList}>
                    <Text style={[styles.sectionDescription, { color: vars.secondaryTextColor }]}>
                        Choose which AI the assistant should use.
                    </Text>

                    <ProviderOption
                        Icon={Cloud}
                        tint="sky"
                        title="Cloud AI"
                        description={cloudDescription}
                        selected={provider === "cloud"}
                        disabled={checkingBuiltInSupport}
                        onPress={(enabled) => handleSelectProvider("cloud", enabled)}
                        footer={<TokenUsage />}
                    />

                    <ProviderOption
                        Icon={Cpu}
                        tint="mint"
                        title="Built-in AI"
                        description={builtInDescription}
                        selected={provider === "built-in"}
                        disabled={checkingBuiltInSupport || !supportsBuiltInAI}
                        onPress={(enabled) => handleSelectProvider("built-in", enabled)}
                    />
                </View>
            </Accordion>
        </SettingsRow>
    )
}

function TokenUsage() {
    const { vars } = useThemes()
    const { totalTokens, window } = useTokenUsage()

    const used = window ? Math.max(0, window.limit - window.remaining) : 0
    const fraction = window && window.limit > 0 ? Math.min(1, used / window.limit) : 0
    const subColor = vars.secondaryTextColor

    return (
        <View style={styles.usage}>
            {window ? (
                <>
                    <View style={[styles.progressTrack, { backgroundColor: vars.secondaryBorderColor, marginTop: 0 }]}>
                        <View
                            style={[
                                styles.progressFill,
                                { backgroundColor: vars.accentColor, width: `${Math.round(fraction * 100)}%` },
                            ]}
                        />
                    </View>
                    <Text style={[styles.usageText, { color: vars.textColor }]}>
                        {formatTokens(used)} of {formatTokens(window.limit)} tokens used
                    </Text>
                    <Text style={[styles.usageSub, { color: subColor }]}>
                        {window.reset ? `Resets in ${window.reset} - ` : ""}
                        {formatTokens(totalTokens)} lifetime tokens
                    </Text>
                </>
            ) : totalTokens > 0 ? (
                <Text style={[styles.usageSub, { color: subColor }]}>
                    {formatTokens(totalTokens)} lifetime tokens - window usage appears after your next chat
                </Text>
            ) : (
                <Text style={[styles.usageSub, { color: subColor }]}>
                    Token usage appears here after your first chat.
                </Text>
            )}
        </View>
    )
}

function ProviderOption({
    Icon,
    tint,
    title,
    description,
    selected,
    loading = false,
    progress,
    disabled = false,
    onPress,
    footer,
}: {
    Icon: LucideIcon
    tint: TintKey
    title: string
    description: string
    selected: boolean
    loading?: boolean
    progress?: number
    disabled?: boolean
    onPress: (enabled: boolean) => void | Promise<void>
    footer?: React.ReactNode
}) {
    const { vars } = useThemes()

    return (
        <View
            style={[
                styles.option,
                {
                    backgroundColor: selected ? vars.accentSoftColor : vars.secondaryBackgroundColor,
                    opacity: disabled && !loading ? 0.5 : 1,
                },
            ]}
        >
            <TintBadge Icon={Icon} tint={tint} size={36} />

            <View style={styles.optionText}>
                <Text style={[styles.optionTitle, { color: vars.textColor }]}>{title}</Text>

                <Text style={[styles.optionDescription, { color: vars.secondaryTextColor }]}>{description}</Text>

                {loading && progress !== undefined && (
                    <View style={[styles.progressTrack, { backgroundColor: vars.secondaryBorderColor }]}>
                        <View
                            style={[
                                styles.progressFill,
                                {
                                    backgroundColor: vars.accentColor,
                                    width: `${Math.round(progress * 100)}%`,
                                },
                            ]}
                        />
                    </View>
                )}

                {footer}
            </View>

            <CustomSwitch
                value={selected}
                onChange={(enabled) => {
                    if (enabled === selected) {
                        return
                    }

                    void onPress(enabled)
                }}
                disabled={disabled}
            />
        </View>
    )
}

const styles = StyleSheet.create({
    accordionContent: {
        paddingHorizontal: SPACING.l,
        paddingBottom: SPACING.l,
    },

    settingsList: {
        gap: SPACING.s,
    },

    sectionDescription: {
        fontSize: 13,
        marginBottom: 2,
    },

    option: {
        minHeight: 68,
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
        paddingHorizontal: SPACING.m,
        paddingVertical: SPACING.m,
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
    },

    optionText: {
        flex: 1,
    },

    optionTitle: {
        fontFamily: DISPLAY_FONT,
        fontSize: 16,
        fontWeight: "700",
    },

    optionDescription: {
        fontSize: 13,
        marginTop: 2,
        lineHeight: 18,
    },

    progressTrack: {
        height: 6,
        borderRadius: BORDER_RADIUS_FULL,
        overflow: "hidden",
        marginTop: SPACING.s,
    },

    progressFill: {
        height: "100%",
        borderRadius: BORDER_RADIUS_FULL,
    },

    usage: {
        marginTop: 10,
        gap: 4,
    },

    usageText: {
        fontSize: 13,
        fontWeight: "600",
    },

    usageSub: {
        fontSize: 12,
    },
})
