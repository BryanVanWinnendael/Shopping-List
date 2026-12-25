import { useEffect, useState } from "react"
import { StyleSheet, Text, View } from "react-native"
import useThemes from "@/theme/useThemes"
import { CLOUD_PROVIDERS } from "@/features/assistant/lib/cloudProviders"
import {
    formatCount,
    formatDuration,
    getUsageTotals,
    loadAiUsage,
    type UsageTotals,
    useAiUsage,
} from "@/features/assistant/lib/usage"
import { BORDER_RADIUS_FULL, SPACING } from "@/theme/tokens"

const hasKey = () => CLOUD_PROVIDERS.some((provider) => provider.apiKey?.trim())

/** Re-render every second so "back in" counts down. */
function useNow() {
    const [now, setNow] = useState(Date.now())
    useEffect(() => {
        const id = setInterval(() => setNow(Date.now()), 1000)
        return () => clearInterval(id)
    }, [])
    return now
}

function useTotals(now: number) {
    const usage = useAiUsage()
    useEffect(() => {
        void loadAiUsage()
    }, [])
    return getUsageTotals(usage, now)
}

/** Groq can't answer right now: rate limited, or today's requests are used up. */
const groqOut = (totals: UsageTotals) => !!totals.groqBusyUntil || (totals.known && totals.left === 0)

/** One line for the chat header. Empty until there's a number to show. */
export function useUsageSummary(): string {
    const now = useNow()
    const totals = useTotals(now)

    if (totals.busyUntil) return `Busy · back in ${formatDuration(totals.busyUntil - now)}`
    if (groqOut(totals) && totals.fallbackReady) return "Main AI busy · backup still available"
    if (!totals.known) return ""
    return `${formatCount(totals.left)} requests left today`
}

/** What's left today for everyone together, as one bar. */
export default function UsagePanel() {
    const { vars } = useThemes()
    const now = useNow()
    const totals = useTotals(now)

    if (!hasKey()) {
        return <Text style={[styles.note, { color: vars.secondaryTextColor }]}>No cloud AI key is set.</Text>
    }

    if (!totals.known && !totals.busyUntil && !totals.groqBusyUntil) {
        return (
            <Text style={[styles.note, { color: vars.secondaryTextColor }]}>
                Shows up after the first message to the assistant.
            </Text>
        )
    }

    const fraction = totals.limit > 0 ? Math.max(0, Math.min(1, totals.left / totals.limit)) : 0
    const low = fraction < 0.15
    const detail = `${formatCount(totals.left)} of ${formatCount(totals.limit)} left`

    return (
        <View style={styles.panel}>
            <Text style={[styles.label, { color: vars.textColor }]}>Requests left today</Text>
            <View
                style={[styles.track, { backgroundColor: vars.secondaryBorderColor }]}
                accessible
                accessibilityRole="progressbar"
                accessibilityLabel="Requests left today"
                accessibilityValue={{ min: 0, max: totals.limit, now: totals.left, text: detail }}
            >
                <View
                    style={[
                        styles.fill,
                        {
                            backgroundColor: low ? vars.dangerColor : vars.accentColor,
                            width: `${Math.round(fraction * 100)}%`,
                        },
                    ]}
                />
            </View>
            <Text style={[styles.detail, { color: vars.secondaryTextColor }]}>{detail}</Text>
            {totals.busyUntil ? (
                <Text style={[styles.detail, { color: vars.dangerColor }]}>
                    Too many messages right now · back in {formatDuration(totals.busyUntil - now)}
                </Text>
            ) : (
                groqOut(totals) && (
                    <Text style={[styles.detail, { color: vars.textColor }]}>
                        {totals.groqBusyUntil
                            ? `Busy · full speed again in ${formatDuration(totals.groqBusyUntil - now)}. `
                            : "Used up for today. "}
                        {totals.fallbackReady ? "The backup AI still answers, so you can keep chatting." : ""}
                    </Text>
                )
            )}
            <Text style={[styles.note, { color: vars.secondaryTextColor }]}>Shared by everyone using the app.</Text>
        </View>
    )
}

const styles = StyleSheet.create({
    panel: {
        gap: SPACING.s,
    },
    label: {
        fontSize: 13,
        fontWeight: "600",
    },
    track: {
        height: 6,
        borderRadius: BORDER_RADIUS_FULL,
        overflow: "hidden",
    },
    fill: {
        height: "100%",
        borderRadius: BORDER_RADIUS_FULL,
    },
    detail: {
        fontSize: 12,
    },
    note: {
        fontSize: 12,
        lineHeight: 17,
    },
})
