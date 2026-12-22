import { useSyncExternalStore } from "react"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { countAiRequest, watchAiRequests } from "@/lib/firebase"
import { CLOUD_PROVIDERS, type CloudTarget } from "./cloudProviders"

/**
 * How much AI is left today, for everyone together (all phones share the keys).
 *
 * - Groq sends its real limits with every reply, counted on Groq's side for
 *   the whole key: requests per day and tokens per minute, per model.
 * - OpenRouter doesn't send its free-model quota, so every phone adds its free
 *   requests to one shared daily counter in Firebase. If that counter can't be
 *   reached, this phone's own count is used instead.
 * - A 429 marks a model as busy until it can be used again.
 */

const STORAGE_KEY = "ai_usage_v3"

/** A limit as the provider reported it, with an absolute reset time. */
export type Limit = { limit: number; remaining: number; resetAt: number | null }

export type ModelUsage = {
    /** Groq: requests per day. */
    requests?: Limit
    /** Groq: tokens per minute. */
    tokens?: Limit
    /** Rate limited (429) until this time. */
    limitedUntil?: number | null
}

export type OpenRouterAccount = { isFreeTier: boolean; fetchedAt: number }

type DayCount = { date: string; count: number }

export type UsageState = {
    /** Per "provider:model". */
    models: Record<string, ModelUsage>
    openRouterAccount: OpenRouterAccount | null
    /** Free OpenRouter requests today, all phones (from Firebase). Null until known. */
    freeShared: DayCount | null
    /** The same, this phone only: the fallback when Firebase can't be reached. */
    freeLocal: DayCount
}

/** OpenRouter's free quota resets at 00:00 UTC, so its days are UTC days. */
const utcDate = () => new Date().toISOString().slice(0, 10)

let state: UsageState = {
    models: {},
    openRouterAccount: null,
    freeShared: null,
    freeLocal: { date: utcDate(), count: 0 },
}
const listeners = new Set<() => void>()

function update(next: UsageState) {
    state = next
    listeners.forEach((listener) => listener())
    const { freeShared, ...persisted } = state
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(persisted)).catch(() => {})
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

let started = false

/** Loads what's known and starts following the shared counter. Safe to call often. */
export async function loadAiUsage() {
    if (started) return
    started = true

    try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY)
        if (raw) state = { ...state, ...JSON.parse(raw), freeShared: state.freeShared }
    } catch {
        // Start fresh; usage is informational only.
    }
    listeners.forEach((listener) => listener())

    watchAiRequests((value) => update({ ...state, freeShared: value ?? { date: "", count: 0 } })).catch(() => {
        // No shared counter (offline or not allowed): the local count stays in use.
    })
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

const isFreeOpenRouterModel = (target: CloudTarget) =>
    target.provider.id === "openrouter" && (target.model.endsWith(":free") || target.model === "openrouter/free")

const keyOf = (target: CloudTarget) => `${target.provider.id}:${target.model}`

// ---------------------------------------------------------------------------
// Recording

export function recordAiSuccess(target: CloudTarget, headers: Headers) {
    const key = keyOf(target)
    const previous = state.models[key] ?? {}
    let { freeLocal } = state

    if (isFreeOpenRouterModel(target)) {
        const date = utcDate()
        freeLocal = { date, count: freeLocal.date === date ? freeLocal.count + 1 : 1 }
        void countAiRequest(date).catch(() => {})
    }

    update({
        ...state,
        freeLocal,
        models: {
            ...state.models,
            [key]: {
                requests: readLimit(headers, "requests") ?? previous.requests,
                tokens: readLimit(headers, "tokens") ?? previous.tokens,
                limitedUntil: null,
            },
        },
    })
}

export function recordAiFailure(target: CloudTarget, status: number, headers: Headers) {
    if (status !== 429) return
    const key = keyOf(target)
    const previous = state.models[key] ?? {}

    update({
        ...state,
        models: {
            ...state.models,
            [key]: {
                requests: readLimit(headers, "requests") ?? previous.requests,
                tokens: readLimit(headers, "tokens") ?? previous.tokens,
                limitedUntil: limitedUntil(headers),
            },
        },
    })
}

// ---------------------------------------------------------------------------
// OpenRouter account (decides its free quota)

const OPENROUTER_REFRESH_MS = 10 * 60_000

export async function refreshOpenRouterAccount() {
    const provider = CLOUD_PROVIDERS.find((entry) => entry.id === "openrouter")
    const apiKey = provider?.apiKey?.trim().replace(/^["']|["']$/g, "")
    if (!provider || !apiKey) return
    if (state.openRouterAccount && Date.now() - state.openRouterAccount.fetchedAt < OPENROUTER_REFRESH_MS) return

    try {
        const response = await fetch(`${provider.baseUrl}/key`, { headers: { Authorization: `Bearer ${apiKey}` } })
        if (!response.ok) return
        const data = (await response.json())?.data
        if (!data) return
        update({ ...state, openRouterAccount: { isFreeTier: !!data.is_free_tier, fetchedAt: Date.now() } })
    } catch {
        // Offline: keep the last known status.
    }
}

/**
 * OpenRouter's free-model requests per day: 50 on a free account, 1,000 once
 * the account bought credits. (OpenRouter can change these.)
 */
const openRouterFreeDailyLimit = (account: OpenRouterAccount | null) => (account && !account.isFreeTier ? 1000 : 50)

// ---------------------------------------------------------------------------
// The total for everyone

/** A window that already reset is full again, whatever was last reported. */
const current = (limit: Limit, now: number): Limit =>
    limit.resetAt !== null && limit.resetAt <= now ? { ...limit, remaining: limit.limit, resetAt: null } : limit

export type UsageTotals = {
    /** Requests left today, all models together, for everyone. */
    left: number
    /** Today's total allowance. */
    limit: number
    /** Every model is rate limited until this time; null when one is free. */
    busyUntil: number | null
    /** False until at least one source reported a number. */
    known: boolean
}

export function getUsageTotals(usage: UsageState, now = Date.now()): UsageTotals {
    let left = 0
    let limit = 0
    let known = false
    const busyTimes: number[] = []
    let models = 0

    for (const provider of CLOUD_PROVIDERS) {
        if (!provider.apiKey?.trim()) continue

        for (const model of provider.models) {
            models++
            const until = usage.models[`${provider.id}:${model}`]?.limitedUntil ?? 0
            if (until > now) busyTimes.push(until)
        }

        if (provider.id === "openrouter") {
            const date = utcDate()
            const shared = usage.freeShared
            const used =
                shared !== null
                    ? shared.date === date
                        ? shared.count
                        : 0
                    : usage.freeLocal.date === date
                      ? usage.freeLocal.count
                      : 0
            const allowance = openRouterFreeDailyLimit(usage.openRouterAccount)
            limit += allowance
            left += Math.max(0, allowance - used)
            known = true
            continue
        }

        for (const model of provider.models) {
            const requests = usage.models[`${provider.id}:${model}`]?.requests
            if (!requests) continue
            const { remaining, limit: max } = current(requests, now)
            left += remaining
            limit += max
            known = true
        }
    }

    return {
        left,
        limit,
        busyUntil: models > 0 && busyTimes.length === models ? Math.min(...busyTimes) : null,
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
