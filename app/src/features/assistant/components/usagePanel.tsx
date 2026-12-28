import { StyleSheet, Text, View } from "react-native"
import useThemes from "@/theme/useThemes"
import { formatCount, formatDuration, useAiUsage } from "@/features/assistant/lib/usage"
import { BORDER_RADIUS_FULL, SPACING } from "@/theme/tokens"

/** One line for the chat header. Empty until there's a number to show. */
export function useUsageSummary(enabled: boolean) {
    const usage = useAiUsage(enabled)

    if (!usage) return ""
    if (usage.busyMs > 0) return `Busy · back in ${formatDuration(usage.busyMs)}`
    if (usage.isBackupUsed) return "Main AI busy · backup still available"
    return usage.left === null ? "" : `${formatCount(usage.left)} requests left today`
}

/** What's left today for everyone together, as one bar. */
export default function UsagePanel() {
    const { vars } = useThemes()
    const usage = useAiUsage()
    const noteStyle = [styles.note, { color: vars.secondaryTextColor }]

    if (usage && !usage.hasKey) return <Text style={noteStyle}>The server has no key for a cloud AI.</Text>
    if (!usage || (usage.left === null && usage.mainBusyMs === 0)) {
        return <Text style={noteStyle}>Shows up after the first message to the assistant.</Text>
    }

    const { limit, mainBusyMs, busyMs, isBackupUsed } = usage
    const left = usage.left ?? 0
    const fraction = limit > 0 ? Math.max(0, Math.min(1, left / limit)) : 0
    const detail = `${formatCount(left)} of ${formatCount(limit)} left`

    return (
        <View style={styles.panel}>
            {usage.left !== null && (
                <>
                    <Text style={[styles.label, { color: vars.textColor }]}>Requests left today</Text>
                    <View
                        style={[styles.track, { backgroundColor: vars.secondaryBorderColor }]}
                        accessible
                        accessibilityRole="progressbar"
                        accessibilityLabel="Requests left today"
                        accessibilityValue={{ min: 0, max: limit, now: left, text: detail }}
                    >
                        <View
                            style={[
                                styles.fill,
                                {
                                    backgroundColor: fraction < 0.15 ? vars.dangerColor : vars.accentColor,
                                    width: `${Math.round(fraction * 100)}%`,
                                },
                            ]}
                        />
                    </View>
                    <Text style={[styles.detail, { color: vars.secondaryTextColor }]}>{detail}</Text>
                </>
            )}
            {busyMs > 0 && (
                <Text style={[styles.detail, { color: vars.dangerColor }]}>
                    Too many messages right now · back in {formatDuration(busyMs)}
                </Text>
            )}
            {isBackupUsed && (
                <Text style={[styles.detail, { color: vars.textColor }]}>
                    {mainBusyMs > 0
                        ? `Busy · full speed again in ${formatDuration(mainBusyMs)}. `
                        : "Used up for today. "}
                    The backup AI still answers, so you can keep chatting.
                </Text>
            )}
            <Text style={noteStyle}>Shared by everyone using the app.</Text>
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
