import { useEffect, useState } from "react"
import { StyleSheet, Text, View } from "react-native"
import { Cloud, LucideIcon, Power, Smartphone } from "lucide-react-native"
import ProviderOption from "@/features/assistant/components/providerOption"
import Mascot from "@/components/mascot"
import { DisplayText } from "@/components/ui"
import useThemes from "@/theme/useThemes"
import { SPACING } from "@/theme/tokens"
import { supportsOnDeviceAI } from "@/features/assistant/lib/settings"
import { AIProvider } from "@/features/assistant/types"
import { TintKey } from "@/theme/palettes"

type Props = {
    onSelectProvider: (provider: AIProvider) => Promise<void>
}

type Option = {
    id: AIProvider
    title: string
    description: string
    badge: string
    Icon: LucideIcon
    tint: TintKey
}

const OPTIONS: Option[] = [
    {
        id: "cloud",
        title: "Cloud AI",
        description: "Powerful AI running in the cloud. Requires an internet connection.",
        badge: "Powerful",
        Icon: Cloud,
        tint: "sky",
    },
    {
        id: "built-in",
        title: "Built-in AI",
        description: "Use the AI model available on your device. Your conversations stay on your device.",
        badge: "Private",
        Icon: Smartphone,
        tint: "lilac",
    },
    {
        id: "disabled",
        title: "Disabled",
        description: "Disable the AI assistant and the shake gesture.",
        badge: "Off",
        Icon: Power,
        tint: "peach",
    },
]

export default function ProviderSetup({ onSelectProvider }: Props) {
    const { vars } = useThemes()

    const [selectedProvider, setSelectedProvider] = useState<AIProvider | null>(null)
    const [supportsBuiltInAI, setSupportsBuiltInAI] = useState(false)
    const [checkingSupport, setCheckingSupport] = useState(true)

    useEffect(() => {
        let mounted = true

        supportsOnDeviceAI()
            .catch((error) => {
                console.error("Failed to check built-in AI support:", error)
                return false
            })
            .then((supported) => {
                if (!mounted) return

                setSupportsBuiltInAI(supported)
                setCheckingSupport(false)
            })

        return () => {
            mounted = false
        }
    }, [])

    const builtInUnavailable = checkingSupport || !supportsBuiltInAI

    const getDescription = (option: Option) => {
        if (option.id !== "built-in") return option.description
        if (checkingSupport) return "Checking device support..."
        if (!supportsBuiltInAI) return "Built-in AI is not supported on this device."
        return option.description
    }

    const handleSelect = async (provider: AIProvider) => {
        if (provider === "built-in" && builtInUnavailable) return

        setSelectedProvider(provider)

        try {
            await onSelectProvider(provider)
        } catch (error) {
            console.error("Failed to select AI provider:", error)
            setSelectedProvider(null)
        }
    }

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Mascot mood="wave" size={56} ground={false} />
                <View style={styles.headerText}>
                    <DisplayText style={styles.title}>Set up AI</DisplayText>
                    <Text style={[styles.description, { color: vars.secondaryTextColor }]}>
                        Choose how you want the AI assistant to run.
                    </Text>
                </View>
            </View>

            <View style={styles.options}>
                {OPTIONS.map((option) => (
                    <ProviderOption
                        key={option.id}
                        title={option.title}
                        description={getDescription(option)}
                        badge={option.badge}
                        Icon={option.Icon}
                        tint={option.tint}
                        selected={selectedProvider === option.id}
                        disabled={option.id === "built-in" && builtInUnavailable}
                        onPress={() => handleSelect(option.id)}
                    />
                ))}
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: SPACING.l,
        paddingTop: SPACING.s,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        marginBottom: SPACING.xl,
    },
    headerText: {
        flex: 1,
    },
    title: {
        fontSize: 24,
        fontWeight: "800",
        letterSpacing: -0.4,
        marginBottom: 2,
    },
    description: {
        fontSize: 15,
        lineHeight: 21,
    },
    options: {
        gap: SPACING.m,
    },
})
