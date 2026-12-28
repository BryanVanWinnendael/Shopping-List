import { ungzip } from "pako"
import { Log } from "@/types/generated/models/log"
import { SpanNode } from "@/types/generated/models/span_node"
import { Trace } from "@/types/generated/models/trace"

/** Slower than this stands out; the services use the same limit in their own output. */
const SLOW_MS = 1000

const GATEWAY = "API Gateway"
const MAX_ERROR_LENGTH = 200

/** One service's part in a request. */
export type LogStep = {
    id: string
    service: string
    /** How deep in the chain: 0 is the service the app called. */
    depth: number
    path: string
    method: string | null
    status: number | null
    error: boolean
    /** Milliseconds after the request started. */
    offset: number
    /** Null when it wasn't measured. */
    duration: number | null
    text: string
    /** Compressed; read them with `readBody`. */
    sent: string | null
    received: string | null
}

/** One request of the app, with every service that worked on it. */
export type LogEntry = {
    id: string
    /** Who did it. Null when it isn't known, like in older versions of the app. */
    user: string | null
    sessionId: string | null
    title: string
    params: [name: string, value: string][]
    method: string | null
    /** The service that did the work, not the gateway in front of it. */
    service: string
    status: number | null
    error: boolean
    errorText: string | null
    slow: boolean
    /** When it started, in milliseconds. */
    time: number
    duration: number | null
    steps: LogStep[]
    searchText: string
}

/** The services send up to nine decimals, which not every date parser takes. */
function parseTime(value?: string | null) {
    if (!value) return NaN
    return Date.parse(value.replace(/\.(\d+)/, (_match, digits: string) => `.${digits.padEnd(3, "0").slice(0, 3)}`))
}

export function readBody(compressed?: string | null) {
    if (!compressed) return null
    try {
        const bytes = Uint8Array.from(atob(compressed), (character) => character.charCodeAt(0))
        return ungzip(bytes, { toText: true })
    } catch (error) {
        console.error("Failed to read a log body:", error)
        return null
    }
}

export function prettyBody(body: string) {
    try {
        return JSON.stringify(JSON.parse(body), null, 2)
    } catch {
        return body
    }
}

const serviceName = (name?: string | null) => name?.replace(/\s*µS$/, "").trim() || "Unknown"

const decode = (text: string) => {
    try {
        return decodeURIComponent(text.replace(/\+/g, " "))
    } catch {
        return text
    }
}

/** "/api/recipes/7ece0cdd-…" as "/recipes/7ece…": the long ids say nothing in a list. */
const shortPath = (path: string) =>
    decode(path.replace(/^\/api(?=\/)/, "")).replace(/([0-9a-f]{4})[0-9a-f]{4}-[0-9a-f-]{27}/gi, "$1…")

const splitPath = (full: string) => {
    const [path, query = ""] = full.split("?")
    const params = query
        .split("&")
        .filter(Boolean)
        .map((part): [string, string] => {
            const [name, ...value] = part.split("=")
            return [decode(name), decode(value.join("="))]
        })
    return { path, params }
}

/** What went wrong, from the answer of the service: `{"error": "..."}` or plain text. */
function readError(compressed: string | null) {
    const body = readBody(compressed)?.trim()
    if (!body) return null

    let text = body
    try {
        const json = JSON.parse(body)
        const message = json?.error ?? json?.message
        if (typeof message === "string") text = message
    } catch {
        // Not JSON: the text itself is the message.
    }
    return text.trim().slice(0, MAX_ERROR_LENGTH) || null
}

type Timed = Omit<LogStep, "offset"> & { start: number }

function collectSteps(node: SpanNode, depth: number, steps: Timed[]) {
    const logs = [node.request, node.response].filter((log): log is Log => !!log)

    if (logs.length) {
        const { request, response } = node
        const log = response ?? request!
        const duration = response?.durationMs ?? request?.durationMs ?? null
        // Both logs are written when the work is done, so the start is a duration earlier.
        const end = parseTime(log.dateTime)

        steps.push({
            id: node.spanId,
            service: serviceName(node.service || log.service),
            depth,
            // Only the request has the parameters in its path.
            path: request?.path ?? log.path ?? "",
            method: log.httpMethod ?? null,
            status: response?.statusCode ?? null,
            error: logs.some((item) => !!item.error),
            start: end - (duration ?? 0),
            // Under a millisecond isn't sent, but the answer shows it was measured.
            duration: duration ?? (response ? 0 : null),
            text: log.text,
            sent: request?.requestBodyCompressed ?? null,
            received: response?.responseBodyCompressed ?? request?.responseBodyCompressed ?? null,
        })
    }

    // A step whose own logs are gone still leads to the ones below it.
    const childDepth = logs.length ? depth + 1 : depth
    for (const child of node.children ?? []) collectSteps(child, childDepth, steps)
}

/** The tree order of the server is random between steps next to each other; start time is not. */
const childrenByStart = (node: SpanNode): SpanNode => {
    const startOf = ({ request, response }: SpanNode) => {
        const log = response ?? request
        return log ? parseTime(log.dateTime) - (log.durationMs ?? 0) : 0
    }
    return {
        ...node,
        children: (node.children ?? []).map(childrenByStart).sort((a, b) => startOf(a) - startOf(b)),
    }
}

function toLogEntry(trace: Trace, user: string | null): LogEntry | null {
    const timed: Timed[] = []
    const top: SpanNode = { spanId: "", service: "", children: trace.roots ?? [] }
    collectSteps(childrenByStart(top), 0, timed)
    if (!timed.length) return null

    const start = Math.min(...timed.map((step) => step.start))
    const steps = timed.map(({ start: stepStart, ...step }) => ({ ...step, offset: stepStart - start }))

    const first = steps[0]
    const worker = steps.find((step) => step.service !== GATEWAY) ?? first
    // The deepest one failed first; the ones above it only passed it on.
    const failed = steps.reduce<LogStep | null>(
        (deepest, step) => (step.error && step.depth >= (deepest?.depth ?? 0) ? step : deepest),
        null
    )
    const { path, params } = splitPath(first.path)

    // The app logs its own database actions, with what it did as the body.
    const isAppAction = first.service === "App" && !path.startsWith("/")
    const appText = isAppAction ? readBody(first.received) : null
    const title = appText || shortPath(path) || first.text || "Request"
    const errorText = failed && !isAppAction ? readError(failed.received) : null

    return {
        id: trace.traceId,
        user,
        sessionId: trace.sessionId || null,
        title,
        params,
        method: first.method,
        service: worker.service,
        status: first.status,
        error: !!failed,
        errorText,
        slow: (first.duration ?? 0) > SLOW_MS,
        time: start,
        duration: first.duration,
        steps,
        searchText: [
            title,
            user,
            errorText,
            trace.traceId,
            trace.sessionId,
            ...steps.flatMap((step) => [step.service, decode(step.path), step.method, step.status, step.text]),
        ]
            .filter((part) => part != null)
            .join("\n")
            .toLowerCase(),
    }
}

/** What was worked out before, since a trace never changes. */
const known = new WeakMap<Trace, LogEntry | null>()

function readLogEntry(trace: Trace, user: string | null) {
    let entry = known.get(trace)
    if (entry === undefined || (entry && entry.user !== user)) {
        entry = toLogEntry(trace, user)
        known.set(trace, entry)
    }
    return entry
}

/** Newest first. */
export function toLogEntries(traces: Trace[]) {
    // The first requests can leave before the app has read who uses it. The others of that session know.
    const users = new Map<string, string>()
    for (const { sessionId, user } of traces) if (sessionId && user) users.set(sessionId, user)

    return traces
        .map((trace) => readLogEntry(trace, trace.user || users.get(trace.sessionId ?? "") || null))
        .filter((entry): entry is LogEntry => entry !== null)
        .sort((a, b) => b.time - a.time)
}

export function formatDuration(ms: number | null) {
    if (ms === null) return ""
    if (ms < 1) return "<1 ms"
    if (ms < 1000) return `${Math.round(ms)} ms`
    return `${(ms / 1000).toFixed(1)} s`
}

export function formatSize(length: number) {
    if (length < 1024) return `${length} B`
    if (length < 1024 * 1024) return `${(length / 1024).toFixed(1)} KB`
    return `${(length / 1024 / 1024).toFixed(1)} MB`
}

const pad = (value: number) => String(value).padStart(2, "0")

export function formatClock(time: number) {
    const date = new Date(time)
    return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

export function formatDay(time: number, now = Date.now()) {
    const date = new Date(time)
    const day = date.toDateString()
    const yesterday = new Date(now)
    yesterday.setDate(yesterday.getDate() - 1)

    if (day === new Date(now).toDateString()) return "Today"
    if (day === yesterday.toDateString()) return "Yesterday"
    return date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })
}

/** The usual duration: half of the requests are faster. One slow request doesn't move it. */
export function usualDuration(entries: LogEntry[]) {
    const durations = entries.flatMap((entry) => entry.duration ?? []).sort((a, b) => a - b)
    return durations.length ? durations[Math.floor(durations.length / 2)] : null
}
