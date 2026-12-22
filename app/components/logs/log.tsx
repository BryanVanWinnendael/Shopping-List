import { memo, useMemo, useState } from "react"
import { Platform, StyleSheet, Text, View } from "react-native"
import { PressableScale } from "pressto"
import Accordion, { AccordionHeader } from "@/components/accordion"
import LogBodyModal from "@/components/logs/logBodyModal"
import useThemes, { TintKey } from "@/hooks/themes/useThemes"
import { decompress } from "@/lib/logs"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_L, BORDER_RADIUS_M, DISPLAY_FONT, SPACING } from "@/lib/theme"
import { Trace } from "@/types/generated/models/trace"
import { SpanNode } from "@/types/generated/models/span_node"
import { Log as LogType } from "@/types/generated/models/log"

type Props = {
    trace: Trace
}

type Event = {
    type: "request" | "response"
    span: SpanNode
    log: LogType
}

type SelectedBody = {
    title: string
    body: string
}

const MONO_FONT = Platform.OS === "ios" ? "Menlo" : "monospace"

// Garden tints instead of traffic-light colours: reads go sky, writes mint,
// edits butter, deletes peach. Errors use the danger pair.
const METHOD_TINTS: Record<string, TintKey> = {
    GET: "sky",
    POST: "mint",
    PUT: "butter",
    PATCH: "butter",
    DELETE: "peach",
}

const getMethodTint = (method?: string | null): TintKey =>
    method ? (METHOD_TINTS[method.toUpperCase()] ?? "sky") : "sky"

const formatDuration = (ms?: number | null) => {
    if (ms == null) return ""
    if (ms < 1000) return `${Math.round(ms)} ms`
    return `${(ms / 1000).toFixed(1)} s`
}

function buildEvents(node: SpanNode): Event[] {
    const events: Event[] = []

    if (node.request) {
        events.push({ type: "request", span: node, log: node.request })
    }

    for (const child of node.children ?? []) {
        events.push(...buildEvents(child))
    }

    if (node.response) {
        events.push({ type: "response", span: node, log: node.response })
    }

    return events
}

function useStatusColors() {
    const { vars } = useThemes()

    return (log: LogType) =>
        log.error ? { fg: vars.dangerColor, bg: vars.dangerSoftColor } : { fg: vars.dots.mint, bg: vars.tints.mint }
}

function MethodBadge({ method }: { method: string }) {
    const { vars } = useThemes()
    const tint = getMethodTint(method)

    return (
        <View style={[styles.badge, { backgroundColor: vars.tints[tint] }]}>
            <Text style={[styles.badgeText, { color: vars.dots[tint] }]}>{method}</Text>
        </View>
    )
}

type EventCardProps = {
    event: Event
    onOpenBody: (compressed: string, title: string) => void
}

function EventCard({ event, onOpenBody }: EventCardProps) {
    const { vars } = useThemes()
    const statusColors = useStatusColors()
    const { type, span, log } = event

    const textColor = { color: vars.textColor }
    const isRequest = type === "request"
    const accent = isRequest ? vars.dots.sky : statusColors(log).fg

    return (
        <View style={[styles.event, { backgroundColor: vars.secondaryBackgroundColor }]}>
            <View style={styles.eventHeader}>
                <View style={[styles.dot, { backgroundColor: accent }]} />
                <Text style={[styles.service, textColor]} numberOfLines={1}>
                    {span.service}
                </Text>
                <Text style={[styles.eventType, { color: accent }]}>{isRequest ? "Request" : "Response"}</Text>
            </View>

            {!!log.httpMethod && (
                <View style={styles.methodRow}>
                    <MethodBadge method={log.httpMethod} />
                    <Text style={[styles.path, textColor]} numberOfLines={1}>
                        {log.path}
                    </Text>
                </View>
            )}

            {!isRequest && (log.statusCode != null || log.durationMs != null) && (
                <View style={styles.pills}>
                    {log.statusCode != null && (
                        <View style={[styles.badge, { backgroundColor: statusColors(log).bg }]}>
                            <Text style={[styles.badgeText, { color: statusColors(log).fg }]}>{log.statusCode}</Text>
                        </View>
                    )}
                    {log.durationMs != null && (
                        <View style={[styles.badge, { backgroundColor: vars.surfaceColor }]}>
                            <Text style={[styles.badgeText, { color: vars.secondaryTextColor }]}>
                                {formatDuration(log.durationMs)}
                            </Text>
                        </View>
                    )}
                </View>
            )}

            {!!log.dateTime && <Text style={[styles.meta, { color: vars.secondaryTextColor }]}>{log.dateTime}</Text>}

            {!!log.text && <Text style={[styles.text, textColor]}>{log.text}</Text>}

            {(!!log.requestBodyCompressed || !!log.responseBodyCompressed) && (
                <View style={styles.bodyButtons}>
                    {!!log.requestBodyCompressed && (
                        <PressableScale
                            onPress={() => onOpenBody(log.requestBodyCompressed!, "Request body")}
                            accessibilityRole="button"
                            style={[styles.bodyButton, { backgroundColor: vars.surfaceColor }]}
                        >
                            <Text style={[styles.bodyButtonText, { color: vars.accentColor }]}>Request body</Text>
                        </PressableScale>
                    )}

                    {!!log.responseBodyCompressed && (
                        <PressableScale
                            onPress={() => onOpenBody(log.responseBodyCompressed!, "Response body")}
                            accessibilityRole="button"
                            style={[styles.bodyButton, { backgroundColor: vars.surfaceColor }]}
                        >
                            <Text style={[styles.bodyButtonText, { color: vars.accentColor }]}>Response body</Text>
                        </PressableScale>
                    )}
                </View>
            )}
        </View>
    )
}

function Log({ trace }: Props) {
    const { vars } = useThemes()
    const statusColors = useStatusColors()

    const [expanded, setExpanded] = useState(false)
    const [selected, setSelected] = useState<SelectedBody | null>(null)

    const events = useMemo(() => trace.roots.flatMap(buildEvents), [trace])

    const rootRequest = events.find((e) => e.type === "request")?.log
    const rootResponse = events.findLast((e) => e.type === "response")?.log
    const hasError = events.some((e) => e.log.error)

    const openBody = (compressed: string, title: string) => {
        const body = decompress(compressed)

        if (body) setSelected({ title, body })
    }

    return (
        <>
            <View style={[styles.card, { backgroundColor: vars.surfaceColor }, vars.cardShadow]}>
                <AccordionHeader
                    title={rootRequest?.path ?? "Trace"}
                    titleStyle={styles.title}
                    expanded={expanded}
                    onPress={() => setExpanded((value) => !value)}
                    left={rootRequest?.httpMethod ? <MethodBadge method={rootRequest.httpMethod} /> : undefined}
                    right={hasError ? <View style={[styles.dot, { backgroundColor: vars.dangerColor }]} /> : undefined}
                    subtitle={
                        rootRequest?.dateTime || rootResponse ? (
                            <View style={styles.subHeader}>
                                {!!rootRequest?.dateTime && (
                                    <Text
                                        style={[styles.subtitle, { color: vars.secondaryTextColor }]}
                                        numberOfLines={1}
                                    >
                                        {rootRequest.dateTime}
                                    </Text>
                                )}
                                {rootResponse && (
                                    <Text style={[styles.status, { color: statusColors(rootResponse).fg }]}>
                                        {rootResponse.statusCode} · {formatDuration(rootResponse.durationMs)}
                                    </Text>
                                )}
                            </View>
                        ) : undefined
                    }
                />

                <Accordion expanded={expanded} contentStyle={styles.accordionContent}>
                    <View style={styles.events}>
                        {events.map((event, index) => (
                            <EventCard
                                key={`${event.span.spanId}-${event.type}-${index}`}
                                event={event}
                                onOpenBody={openBody}
                            />
                        ))}
                    </View>
                </Accordion>
            </View>

            <LogBodyModal
                body={selected?.body ?? null}
                title={selected?.title ?? "Body"}
                onClose={() => setSelected(null)}
            />
        </>
    )
}

export default memo(Log)

const styles = StyleSheet.create({
    card: {
        borderRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
        paddingHorizontal: SPACING.l,
        paddingVertical: SPACING.m,
        marginVertical: 5,
    },
    subHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: SPACING.s,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    accordionContent: {
        paddingBottom: SPACING.xs,
    },
    events: {
        marginTop: SPACING.m,
        gap: SPACING.s,
    },
    event: {
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
        padding: SPACING.m,
    },
    eventHeader: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.s,
    },
    eventType: {
        fontFamily: DISPLAY_FONT,
        fontWeight: "700",
        fontSize: 12,
    },
    methodRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.s,
        marginTop: SPACING.s,
        minWidth: 0,
    },
    badge: {
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: BORDER_RADIUS_FULL,
    },
    badgeText: {
        fontFamily: MONO_FONT,
        fontWeight: "700",
        fontSize: 11,
    },
    path: {
        flex: 1,
        fontFamily: MONO_FONT,
        fontSize: 13,
        minWidth: 0,
    },
    title: {
        fontSize: 16,
    },
    subtitle: {
        fontSize: 13,
        flex: 1,
        minWidth: 0,
    },
    status: {
        fontWeight: "600",
        fontSize: 13,
        fontFamily: MONO_FONT,
    },
    service: {
        flex: 1,
        fontWeight: "600",
        fontSize: 14,
        minWidth: 0,
    },
    text: {
        marginTop: 6,
        fontFamily: MONO_FONT,
        fontSize: 13,
        lineHeight: 19,
    },
    meta: {
        marginTop: 4,
        fontSize: 12,
    },
    pills: {
        flexDirection: "row",
        gap: 6,
        marginTop: SPACING.s,
    },
    bodyButtons: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: SPACING.s,
        marginTop: 10,
    },
    bodyButton: {
        minHeight: 34,
        borderRadius: BORDER_RADIUS_FULL,
        paddingHorizontal: 14,
        justifyContent: "center",
    },
    bodyButtonText: {
        fontFamily: DISPLAY_FONT,
        fontWeight: "700",
        fontSize: 14,
    },
})
