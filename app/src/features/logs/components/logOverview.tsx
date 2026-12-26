import { memo, ReactNode, useMemo } from "react"
import { ScrollView, StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native"
import { getServiceStyle } from "@/features/logs/components/logStyle"
import Option from "@/features/recipes/components/filter/option"
import { Card, DisplayText } from "@/components/ui"
import Avatar from "@/features/users/components/avatar"
import { LogFilter, LogUser } from "@/features/logs/hooks/useLogs"
import useThemes from "@/theme/useThemes"
import { formatDuration, LogEntry, usualDuration } from "@/features/logs/logView"
import { BORDER_RADIUS_FULL, SPACING } from "@/theme/tokens"
import { plural } from "@/lib/utils"

const BARS = 40
const BAR_MIN = 4
const BAR_MAX = 48
// From here on a bar is full height.
const FULL_MS = 3000

/** Steps of ten look equally big, so 20 ms and 200 ms both stay readable next to 3 s. */
const barHeight = (duration: number | null) => {
    const part = Math.log10(Math.min(duration ?? 0, FULL_MS) + 1) / Math.log10(FULL_MS + 1)
    return BAR_MIN + part * (BAR_MAX - BAR_MIN)
}

/** How things are going at a glance: errors, the usual speed, and the last requests as bars. */
export const Overview = memo(function Overview({ entries }: { entries: LogEntry[] }) {
    const { vars } = useThemes()

    const errors = entries.filter((entry) => entry.error).length
    const usual = usualDuration(entries)
    const latest = useMemo(() => entries.slice(0, BARS).reverse(), [entries])

    const summary = [plural(entries.length, "request"), usual !== null && `usually ${formatDuration(usual)}`]
        .filter(Boolean)
        .join(", ")

    return (
        <Card style={styles.card}>
            <View accessible>
                <DisplayText style={[styles.headline, errors > 0 && { color: vars.dangerColor }]}>
                    {errors ? plural(errors, "error") : "All good"}
                </DisplayText>
                <Text style={[styles.summary, { color: vars.secondaryTextColor }]}>{summary}</Text>
            </View>

            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.bars}>
                {latest.map((entry) => (
                    <View
                        key={entry.id}
                        style={[
                            styles.bar,
                            {
                                height: barHeight(entry.duration),
                                backgroundColor: entry.error
                                    ? vars.dangerColor
                                    : entry.slow
                                      ? vars.dots.butter
                                      : vars.dots.mint,
                            },
                        ]}
                    />
                ))}
            </View>
        </Card>
    )
})

/** A row of chips that scrolls to the edges of the screen. */
const ChipRow = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => (
    <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={[styles.filters, style]}
        contentContainerStyle={styles.filtersContent}
    >
        {children}
    </ScrollView>
)

type UsersProps = {
    users: LogUser[]
    /** Null is everyone. */
    user: string | null
    onChange: (user: string | null) => void
}

/** Everyone, or the sessions of one person. */
export const Users = ({ users, user: picked, onChange }: UsersProps) => (
    <ChipRow style={styles.users}>
        <Option label="Everyone" active={picked === null} onPress={() => onChange(null)} />
        {users.map(({ user, count }) => (
            <Option
                key={user}
                label={`${user || "Unknown"} ${count}`}
                leading={user ? <Avatar user={user} size={24} /> : null}
                active={user === picked}
                onPress={() => onChange(user === picked ? null : user)}
            />
        ))}
    </ChipRow>
)

type FiltersProps = {
    /** What the counts are about: everything, or what the search found. */
    entries: LogEntry[]
    filter: LogFilter
    onChange: (filter: LogFilter) => void
}

/** Errors, slow requests, or one service. Every chip says how many there are. */
export function Filters({ entries, filter, onChange }: FiltersProps) {
    const { vars } = useThemes()

    const options = useMemo(() => {
        const services = new Map<string, number>()
        // The picked service stays, also when the search has no logs for it.
        if (!["all", "errors", "slow"].includes(filter)) services.set(filter, 0)
        for (const { service } of entries) services.set(service, (services.get(service) ?? 0) + 1)

        return [
            { value: "all", label: "All", count: entries.length },
            { value: "errors", label: "Errors", count: entries.filter((entry) => entry.error).length },
            { value: "slow", label: "Slow", count: entries.filter((entry) => entry.slow).length },
            ...[...services]
                .sort((a, b) => b[1] - a[1])
                .map(([service, count]) => ({ value: service, label: service, count })),
        ].filter(({ value, count }) => count > 0 || value === "all" || value === filter)
    }, [entries, filter])

    const leading = (value: string) => {
        if (value === "all") return null
        if (value === "errors") return <View style={[styles.dot, { backgroundColor: vars.dangerColor }]} />
        if (value === "slow") return <View style={[styles.dot, { backgroundColor: vars.dots.butter }]} />

        const { Icon, tint } = getServiceStyle(value)
        return <Icon size={16} strokeWidth={2.3} color={vars.dots[tint]} />
    }

    return (
        <ChipRow>
            {options.map(({ value, label, count }) => (
                <Option
                    key={value}
                    label={`${label} ${count}`}
                    leading={leading(value)}
                    active={value === filter}
                    onPress={() => onChange(value === filter ? "all" : value)}
                />
            ))}
        </ChipRow>
    )
}

const styles = StyleSheet.create({
    card: {
        gap: SPACING.l,
    },
    headline: {
        fontSize: 26,
        fontWeight: "800",
        letterSpacing: -0.4,
    },
    summary: {
        marginTop: 2,
        fontSize: 15,
    },
    bars: {
        flexDirection: "row",
        alignItems: "flex-end",
        gap: 2,
        height: BAR_MAX,
    },
    bar: {
        flex: 1,
        maxWidth: 10,
        borderRadius: 3,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: BORDER_RADIUS_FULL,
    },
    // To the screen's edges; the vertical padding is room for the chips' shadows.
    filters: {
        marginHorizontal: -SPACING.l,
    },
    // The rows of chips share the room between them.
    users: {
        marginBottom: -SPACING.m,
    },
    filtersContent: {
        gap: SPACING.s,
        paddingHorizontal: SPACING.l,
        paddingVertical: SPACING.m,
    },
})
