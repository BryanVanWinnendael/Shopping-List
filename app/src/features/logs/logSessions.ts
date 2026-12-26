import { formatDay, LogEntry } from "@/features/logs/logView"
import { SESSION_GAP_MS } from "@/lib/session"
import { plural } from "@/lib/utils"

/** What one person did from opening the app until leaving it. */
export type LogSession = {
    id: string
    /** Newest first. */
    entries: LogEntry[]
    errors: number
}

/** Newest first, like the entries have to be. */
export function groupBySession(entries: LogEntry[]) {
    const groups: LogSession[] = []
    const sessions = new Map<string, LogSession>()

    for (const entry of entries) {
        let session = entry.sessionId ? sessions.get(entry.sessionId) : findByTime(groups, entry)
        if (!session) {
            session = { id: entry.sessionId ?? "", entries: [], errors: 0 }
            if (entry.sessionId) sessions.set(entry.sessionId, session)
            groups.push(session)
        }

        session.entries.push(entry)
        // Named after its first entry, which stays the same when new logs come in.
        if (!entry.sessionId) session.id = `without-${entry.id}`
        if (entry.error) session.errors++
    }

    return groups
}

/** Without a session, what happened shortly after each other belongs together. */
function findByTime(sessions: LogSession[], entry: LogEntry) {
    const last = sessions.at(-1)
    const next = last?.entries.at(-1)
    return next && !next.sessionId && next.time - entry.time <= SESSION_GAP_MS ? last : undefined
}

const formatTime = (time: number) => {
    const date = new Date(time)
    return [date.getHours(), date.getMinutes()].map((part) => String(part).padStart(2, "0")).join(":")
}

/** "Today, 14:02 – 14:20" */
export function formatSessionTime({ entries }: LogSession) {
    const start = entries[entries.length - 1].time
    const [from, to] = [formatTime(start), formatTime(entries[0].time)]
    return `${formatDay(start)}, ${from === to ? from : `${from} – ${to}`}`
}

export const countActions = (count: number, errors: number) =>
    [plural(count, "action"), errors > 0 && plural(errors, "error")].filter(Boolean).join(" · ")
