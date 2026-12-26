import { RefObject, useState } from "react"
import { ScrollView, StyleSheet, Text, View } from "react-native"
import { PressableScale } from "pressto"
import LogBody from "@/features/logs/components/logBody"
import { getServiceStyle, MONO_FONT } from "@/features/logs/components/logStyle"
import AppBottomSheet, { BottomSheetRef } from "@/components/bottom-sheet/appBottomSheet"
import SheetHeader from "@/components/bottom-sheet/sheetHeader"
import { Card, DisplayText, TintBadge } from "@/components/ui"
import useThemes from "@/theme/useThemes"
import { formatClock, formatDay, formatDuration, LogEntry, LogStep } from "@/features/logs/logView"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_M, SPACING } from "@/theme/tokens"

const SNAP_POINTS = ["55%", "90%"]

type Props = {
    sheetRef: RefObject<BottomSheetRef | null>
    entry: LogEntry | null
}

/** Everything about one request: how it went, where the time went, and what was said. */
export default function LogSheet({ sheetRef, entry }: Props) {
    return (
        <AppBottomSheet ref={sheetRef} snapPoints={SNAP_POINTS}>
            {/* The key starts every request at the top, with its own picked step. */}
            {entry ? <Details key={entry.id} entry={entry} /> : <View />}
        </AppBottomSheet>
    )
}

/** Opens on what went wrong, else on the service that did the work. */
const pickStep = ({ steps, service }: LogEntry) =>
    steps.reduce<LogStep | null>(
        (deepest, step) => (step.error && step.depth >= (deepest?.depth ?? 0) ? step : deepest),
        null
    ) ??
    steps.find((step) => step.service === service) ??
    steps[0]

function Details({ entry }: { entry: LogEntry }) {
    const { vars } = useThemes()
    const [selectedId, setSelectedId] = useState(() => pickStep(entry).id)
    const selected = entry.steps.find((step) => step.id === selectedId) ?? entry.steps[0]

    // Steps can end a little after the first one, which times itself.
    const total = Math.max(1, ...entry.steps.map((step) => step.offset + (step.duration ?? 0)))

    const facts = [
        entry.status !== null && { label: "Status", value: String(entry.status), danger: entry.error },
        entry.duration !== null && { label: "Took", value: formatDuration(entry.duration), danger: false },
        { label: formatDay(entry.time), value: formatClock(entry.time), danger: false },
    ].filter((fact) => fact !== false)

    return (
        <View style={styles.container}>
            <SheetHeader title={entry.title} />

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <View style={styles.facts}>
                    {facts.map(({ label, value, danger }) => (
                        <View
                            key={label}
                            accessible
                            style={[
                                styles.fact,
                                { backgroundColor: danger ? vars.dangerSoftColor : vars.surfaceColor },
                            ]}
                        >
                            <Text style={[styles.factLabel, { color: vars.secondaryTextColor }]} numberOfLines={1}>
                                {label}
                            </Text>
                            <DisplayText
                                style={[styles.factValue, danger && { color: vars.dangerColor }]}
                                numberOfLines={1}
                            >
                                {value}
                            </DisplayText>
                        </View>
                    ))}
                </View>

                {entry.errorText ? (
                    <View style={[styles.error, { backgroundColor: vars.dangerSoftColor }]}>
                        <Text selectable style={[styles.errorText, { color: vars.dangerColor }]}>
                            {entry.errorText}
                        </Text>
                    </View>
                ) : null}

                {entry.params.length ? (
                    <View style={styles.section}>
                        <DisplayText style={styles.sectionTitle}>Asked for</DisplayText>
                        <Card style={styles.params}>
                            {entry.params.map(([name, value], index) => (
                                <View key={`${name}-${index}`} style={styles.param}>
                                    <Text style={[styles.paramName, { color: vars.secondaryTextColor }]}>{name}</Text>
                                    <Text selectable style={[styles.paramValue, { color: vars.textColor }]}>
                                        {value || "empty"}
                                    </Text>
                                </View>
                            ))}
                        </Card>
                    </View>
                ) : null}

                <View style={styles.section}>
                    <DisplayText style={styles.sectionTitle}>Steps</DisplayText>
                    <Card style={styles.steps}>
                        {entry.steps.map((step) => (
                            <Step
                                key={step.id}
                                step={step}
                                total={total}
                                selected={step.id === selected.id}
                                onPress={() => setSelectedId(step.id)}
                            />
                        ))}
                    </Card>
                </View>

                <View style={styles.section}>
                    <Text selectable style={[styles.path, { color: vars.secondaryTextColor }]}>
                        {[selected.method, selected.path].filter(Boolean).join(" ")}
                    </Text>

                    {selected.sent ? (
                        <LogBody key={`${selected.id}-sent`} title="Sent" compressed={selected.sent} />
                    ) : null}
                    {selected.received ? (
                        <LogBody key={`${selected.id}-received`} title="Received" compressed={selected.received} />
                    ) : null}
                    {!selected.sent && !selected.received ? (
                        <Text style={[styles.nothing, { color: vars.secondaryTextColor }]}>
                            {selected.service} sent and received no data.
                        </Text>
                    ) : null}
                </View>

                <Text selectable style={[styles.id, { color: vars.secondaryTextColor }]}>
                    {[
                        entry.user && `By ${entry.user}`,
                        entry.sessionId && `Session ${entry.sessionId}`,
                        `Trace ${entry.id}`,
                    ]
                        .filter(Boolean)
                        .join("\n")}
                </Text>
            </ScrollView>
        </View>
    )
}

type StepProps = {
    step: LogStep
    total: number
    selected: boolean
    onPress: () => void
}

/** One service, with a bar for when it worked during the request. */
function Step({ step, total, selected, onPress }: StepProps) {
    const { vars } = useThemes()
    const { Icon, tint } = getServiceStyle(step.service)
    const duration = formatDuration(step.duration)

    const left = Math.min(98, (step.offset / total) * 100)
    const width = Math.min(100 - left, Math.max(2, ((step.duration ?? 0) / total) * 100))

    return (
        <PressableScale
            onPress={onPress}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={[step.service, step.error && "failed", step.status, duration]
                .filter(Boolean)
                .join(", ")}
            style={[styles.step, selected && { backgroundColor: vars.secondaryBackgroundColor }]}
        >
            <TintBadge Icon={Icon} tint={tint} size={32} />

            <View style={styles.stepText}>
                <View style={styles.stepHeader}>
                    <Text numberOfLines={1} style={[styles.stepName, { color: vars.textColor }]}>
                        {step.service}
                    </Text>
                    {step.error ? (
                        <Text style={[styles.stepDuration, { color: vars.dangerColor }]}>
                            {step.status ?? "Failed"}
                        </Text>
                    ) : null}
                    <Text style={[styles.stepDuration, { color: vars.secondaryTextColor }]}>{duration}</Text>
                </View>

                {step.duration !== null ? (
                    <View style={[styles.track, { backgroundColor: vars.borderColor }]}>
                        <View
                            style={[
                                styles.bar,
                                {
                                    left: `${left}%`,
                                    width: `${width}%`,
                                    backgroundColor: step.error ? vars.dangerColor : vars.dots[tint],
                                },
                            ]}
                        />
                    </View>
                ) : null}
            </View>
        </PressableScale>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        gap: SPACING.xl,
        paddingHorizontal: 20,
        paddingTop: SPACING.s,
        paddingBottom: SPACING.xxl,
    },
    facts: {
        flexDirection: "row",
        gap: SPACING.s,
    },
    fact: {
        flex: 1,
        gap: 2,
        padding: SPACING.m,
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
    },
    factLabel: {
        fontSize: 13,
    },
    factValue: {
        fontSize: 18,
    },
    error: {
        padding: SPACING.l,
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
    },
    errorText: {
        fontSize: 15,
        lineHeight: 21,
        fontWeight: "500",
    },
    section: {
        gap: SPACING.m,
    },
    sectionTitle: {
        fontSize: 17,
    },
    params: {
        gap: SPACING.s,
        padding: SPACING.l,
    },
    param: {
        flexDirection: "row",
        gap: SPACING.m,
    },
    paramName: {
        width: 90,
        fontSize: 15,
    },
    paramValue: {
        flex: 1,
        fontSize: 15,
        fontWeight: "500",
    },
    steps: {
        gap: 2,
        padding: 6,
    },
    step: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        padding: 10,
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
    },
    stepText: {
        flex: 1,
        gap: 8,
    },
    stepHeader: {
        flexDirection: "row",
        gap: SPACING.s,
    },
    stepName: {
        flex: 1,
        fontSize: 15,
        fontWeight: "600",
    },
    stepDuration: {
        fontSize: 13,
        fontWeight: "500",
        fontVariant: ["tabular-nums"],
    },
    track: {
        height: 6,
        borderRadius: BORDER_RADIUS_FULL,
        overflow: "hidden",
    },
    bar: {
        position: "absolute",
        top: 0,
        bottom: 0,
        borderRadius: BORDER_RADIUS_FULL,
    },
    path: {
        fontFamily: MONO_FONT,
        fontSize: 13,
        lineHeight: 19,
    },
    nothing: {
        fontSize: 15,
    },
    id: {
        fontFamily: MONO_FONT,
        fontSize: 11,
    },
})
