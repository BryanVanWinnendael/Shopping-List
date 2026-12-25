import { useSyncExternalStore } from "react"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { CLOUD_PROVIDERS, getCloudChain, type CloudTarget } from "@/features/assistant/lib/cloudProviders"

/**
 * How much AI is left today, for everyone together (all phones share the keys).
 *
 * - Groq sends its real limits with every reply, counted on Groq's side for
 *   the whole key: requests per day and tokens per minute, per model. The
 *   total is Groq's; OpenRouter is only the fallback and isn't counted.
 * - A 429 marks a model as busy until it can be used again.
 */

const STORAGE_KEY = "ai_usage_v4"

/** A limit as the provider reported it, with an absolute reset time. */
type Limit = { limit: number; remaining: number; resetAt: number | null }

type ModelUsage = {
    /** Groq: requests per day. */
    requests?: Limit
    /** Groq: tokens per minute. */
    tokens?: Limit
    /** Rate limited (429) until this time. */
    limitedUntil?: number | null
}

type UsageState = {
    /** Per "provider:model". */
    models: Record<string, ModelUsage>
}

let state: UsageState = { models: {} }
const listeners = new Set<() => void>()

function update(next: UsageState) {
    state = next
    listeners.forEach((listener) => listener())
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {})
}

export function useAiUsage() {
    return useSyncExternalStore(
        (listener) => {
            listeners.add(listener)
            return () => listeners.delete(listener)
        },
        () => state
    )
}

let loaded = false

/** Loads the last known limits and fills in any Groq model not seen yet. Safe to call often. */
export async function loadAiUsage() {
    if (loaded) return
    loaded = true

    try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY)
        if (raw) state = { ...state, ...JSON.parse(raw) }
    } catch {
        // Start fresh; usage is informational only.
    }
    listeners.forEach((listener) => listener())

    void probeUnseenGroqModels()
}

/**
 * A Groq model only reports its limits when it answers, and the backup model
 * rarely does. So each model without numbers gets one tiny request (costs one
 * of its daily requests) to complete the total.
 */
async function probeUnseenGroqModels() {
    const unseen = getCloudChain().filter(
        (target) => target.provider.id === "groq" && !state.models[keyOf(target)]?.requests
    )

    await Promise.all(
        unseen.map(async (target) => {
            try {
                const response = await fetch(`${target.provider.baseUrl}/chat/completions`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json", Authorization: `Bearer ${target.apiKey}` },
                    body: JSON.stringify({
                        model: target.model,
                        messages: [{ role: "user", content: "hi" }],
                        max_completion_tokens: 8,
                    }),
                })
                if (response.ok) recordAiSuccess(target, response.headers)
                else recordAiFailure(target, response.status, response.headers)
            } catch {
                // Offline: the model fills in after its first real answer.
            }
        })
    )
}

// ---------------------------------------------------------------------------
// Reading provider headers

/** "1h2m3.5s", "59.56s", "120ms" -> milliseconds. */
function parseDuration(raw: string | null): number | null {
    if (!raw) return null
    let total = 0
    let matched = false
    for (const [, value, unit] of raw.matchAll(/(\d+(?:\.\d+)?)(ms|h|m|s)/g)) {
        matched = true
        const n = parseFloat(value)
        total += unit === "h" ? n * 3_600_000 : unit === "m" ? n * 60_000 : unit === "s" ? n * 1000 : n
    }
    return matched ? Math.round(total) : null
}

const int = (headers: Headers, name: string) => {
    const value = parseInt(headers.get(name) ?? "", 10)
    return Number.isNaN(value) ? undefined : value
}

function readLimit(headers: Headers, kind: "requests" | "tokens"): Limit | undefined {
    const limit = int(headers, `x-ratelimit-limit-${kind}`)
    const remaining = int(headers, `x-ratelimit-remaining-${kind}`)
    if (limit === undefined || remaining === undefined) return undefined
    const resetIn = parseDuration(headers.get(`x-ratelimit-reset-${kind}`))
    return { limit, remaining, resetAt: resetIn === null ? null : Date.now() + resetIn }
}

/** When a rate-limited model can be tried again. */
function limitedUntil(headers: Headers): number {
    const retryAfter = parseFloat(headers.get("retry-after") ?? "")
    if (Number.isFinite(retryAfter) && retryAfter > 0) return Date.now() + retryAfter * 1000
    // OpenRouter: an epoch timestamp in ms.
    const reset = int(headers, "x-ratelimit-reset")
    if (reset && reset > 1e12) return reset
    const fromGroq = parseDuration(headers.get("x-ratelimit-reset-tokens") ?? headers.get("x-ratelimit-reset-requests"))
    return Date.now() + (fromGroq ?? 60_000)
}

const keyOf = (target: CloudTarget) => `${target.provider.id}:${target.model}`

// ---------------------------------------------------------------------------
// Recording

function record(target: CloudTarget, headers: Headers, busyUntil: number | null) {
    const key = keyOf(target)
    const previous = state.models[key] ?? {}

    update({
        ...state,
        models: {
            ...state.models,
            [key]: {
                requests: readLimit(headers, "requests") ?? previous.requests,
                tokens: readLimit(headers, "tokens") ?? previous.tokens,
                limitedUntil: busyUntil,
            },
        },
    })
}

export function recordAiSuccess(target: CloudTarget, headers: Headers) {
    record(target, headers, null)
}

export function recordAiFailure(target: CloudTarget, status: number, headers: Headers) {
    if (status === 429) record(target, headers, limitedUntil(headers))
}

// ---------------------------------------------------------------------------
// The total for everyone

/** A window that already reset is full again, whatever was last reported. */
const current = (limit: Limit, now: number): Limit =>
    limit.resetAt !== null && limit.resetAt <= now ? { ...limit, remaining: limit.limit, resetAt: null } : limit

export type UsageTotals = {
    /** Groq requests left today, all models together, for everyone. */
    left: number
    /** Groq's total allowance today. */
    limit: number
    /** Every Groq model is rate limited until this time; null when one is free. */
    groqBusyUntil: number | null
    /** OpenRouter has a key and a model that isn't rate limited, so requests can still go through. */
    fallbackReady: boolean
    /** Every model of every provider is rate limited until this time. */
    busyUntil: number | null
    /** False until Groq reported a number. */
    known: boolean
}

/** Soonest time any of these models is free again, or null when one is free now. */
function allBusyUntil(usage: UsageState, keys: string[], now: number) {
    if (!keys.length) return null
    const times = keys.map((key) => usage.models[key]?.limitedUntil ?? 0)
    return times.every((time) => time > now) ? Math.min(...times) : null
}

export function getUsageTotals(usage: UsageState, now = Date.now()): UsageTotals {
    const withKey = CLOUD_PROVIDERS.filter((provider) => provider.apiKey?.trim())
    const keys = (id: string) =>
        withKey.filter((provider) => provider.id === id).flatMap((provider) => provider.models.map((m) => `${id}:${m}`))

    const groq = keys("groq")
    const openRouter = keys("openrouter")

    let left = 0
    let limit = 0
    let known = false
    for (const key of groq) {
        const requests = usage.models[key]?.requests
        if (!requests) continue
        const reset = current(requests, now)
        left += reset.remaining
        limit += reset.limit
        known = true
    }

    return {
        left,
        limit,
        groqBusyUntil: allBusyUntil(usage, groq, now),
        fallbackReady: openRouter.length > 0 && allBusyUntil(usage, openRouter, now) === null,
        busyUntil: allBusyUntil(usage, [...groq, ...openRouter], now),
        known,
    }
}

// ---------------------------------------------------------------------------
// Formatting

export const formatCount = (value: number) => value.toLocaleString("en-US")

/** 45000 -> "45s", 312000 -> "5m", 18720000 -> "5h 12m". */
export const formatDuration = (ms: number) => {
    const seconds = Math.max(0, Math.ceil(ms / 1000))
    if (seconds < 60) return `${seconds}s`
    const minutes = Math.ceil(seconds / 60)
    if (minutes < 60) return `${minutes}m`
    const hours = Math.floor(minutes / 60)
    const rest = minutes % 60
    return rest ? `${hours}h ${rest}m` : `${hours}h`
}
