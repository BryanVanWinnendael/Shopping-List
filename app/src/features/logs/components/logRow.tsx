import { memo } from "react"
import { StyleSheet, Text, View } from "react-native"
import { PressableScale } from "pressto"
import { TriangleAlert } from "lucide-react-native"
import { getServiceStyle, MONO_FONT } from "@/features/logs/components/logStyle"
import { RowDivider, TintBadge } from "@/components/ui"
import useThemes from "@/theme/useThemes"
import { formatClock, formatDuration, LogEntry } from "@/features/logs/logView"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_L, SPACING } from "@/theme/tokens"

const BADGE = 38

type Props = {
    entry: LogEntry
    /** The first and last round off the card that the rows form together. */
    first: boolean
    last: boolean
    /** Says who did it, for when the rows of everyone are together. */
    showUser?: boolean
    onPress: (entry: LogEntry) => void
}

function LogRow({ entry, first, last, showUser, onPress }: Props) {
    const { vars } = useThemes()
    const { Icon, tint } = getServiceStyle(entry.service)

    const params = entry.params.map(([name, value]) => `${name}=${value}`).join(" ")
    const details = [entry.method, formatClock(entry.time), showUser && entry.user, params].filter(Boolean).join(" · ")
    const duration = formatDuration(entry.duration)

    return (
        <View style={[{ backgroundColor: vars.surfaceColor }, first && styles.first, last && styles.last]}>
            <PressableScale
                onPress={() => onPress(entry)}
                accessibilityRole="button"
                accessibilityLabel={[
                    entry.title,
                    entry.error && "failed",
                    showUser && entry.user && `by ${entry.user}`,
                    entry.service,
                    entry.method,
                    formatClock(entry.time),
                    duration,
                ]
                    .filter(Boolean)
                    .join(", ")}
                style={styles.row}
            >
                {entry.error ? (
                    <View style={[styles.errorBadge, { backgroundColor: vars.dangerSoftColor }]}>
                        <TriangleAlert size={BADGE * 0.5} strokeWidth={2.3} color={vars.dangerColor} />
                    </View>
                ) : (
                    <TintBadge Icon={Icon} tint={tint} size={BADGE} />
                )}

                <View style={styles.text}>
                    <Text numberOfLines={1} style={[styles.title, { color: vars.textColor }]}>
                        {entry.title}
                    </Text>
                    <Text numberOfLines={1} style={[styles.details, { color: vars.secondaryTextColor }]}>
                        {details}
                    </Text>
                    {entry.errorText ? (
                        <Text numberOfLines={2} style={[styles.details, { color: vars.dangerColor }]}>
                            {entry.errorText}
                        </Text>
                    ) : null}
                </View>

                <View style={styles.right}>
                    {entry.error ? (
                        <View style={[styles.status, { backgroundColor: vars.dangerSoftColor }]}>
                            <Text style={[styles.statusText, { color: vars.dangerColor }]}>
                                {entry.status ?? "Failed"}
                            </Text>
                        </View>
                    ) : null}
                    {duration ? (
                        <View style={styles.duration}>
                            {entry.slow ? <View style={[styles.dot, { backgroundColor: vars.dots.butter }]} /> : null}
                            <Text
                                style={[
                                    styles.durationText,
                                    { color: entry.slow ? vars.textColor : vars.secondaryTextColor },
                                ]}
                            >
                                {duration}
                            </Text>
                        </View>
                    ) : null}
                </View>
            </PressableScale>

            {last ? null : <RowDivider inset={SPACING.l + BADGE + SPACING.m} />}
        </View>
    )
}

export default memo(LogRow)

const styles = StyleSheet.create({
    first: {
        borderTopLeftRadius: BORDER_RADIUS_L,
        borderTopRightRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
    },
    last: {
        borderBottomLeftRadius: BORDER_RADIUS_L,
        borderBottomRightRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
    },
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        minHeight: 64,
        paddingHorizontal: SPACING.l,
        paddingVertical: SPACING.m,
    },
    errorBadge: {
        width: BADGE,
        height: BADGE,
        borderRadius: BADGE * 0.34,
        borderCurve: "continuous",
        alignItems: "center",
        justifyContent: "center",
    },
    text: {
        flex: 1,
        minWidth: 0,
        gap: 2,
    },
    title: {
        fontSize: 16,
        fontWeight: "600",
    },
    details: {
        fontSize: 13,
        lineHeight: 18,
    },
    right: {
        alignItems: "flex-end",
        gap: 4,
    },
    status: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: BORDER_RADIUS_FULL,
    },
    statusText: {
        fontFamily: MONO_FONT,
        fontSize: 12,
        fontWeight: "700",
    },
    duration: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },
    dot: {
        width: 7,
        height: 7,
        borderRadius: BORDER_RADIUS_FULL,
    },
    durationText: {
        fontSize: 13,
        fontWeight: "500",
        fontVariant: ["tabular-nums"],
    },
})
