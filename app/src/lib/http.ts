import { AppErrorCode, toErrorCode } from "@/lib/errors"
import { env } from "@/lib/env"
import { getSession } from "@/lib/session"
import { showError } from "@/lib/toast"

const TIMEOUT_MS = 30_000

/** For what takes the server longer, such as an upload. */
export const LONG_TIMEOUT_MS = 120_000

type RequestOptions = {
    url: string
    /** GET when left out. */
    method?: "GET" | "POST" | "PUT" | "DELETE"
    /** Sent as JSON, or as a form when it is FormData. */
    body?: unknown
    /** Query parameters; a list is sent as the same parameter several times. */
    params?: Record<string, unknown>
    timeout?: number
}

/** Gets the code of the error. With a signal, the request stops as soon as that says so. */
export type ErrorHandler = ((code: AppErrorCode) => void) & { signal?: AbortSignal }

/**
 * Asks the API gateway for something. Never throws: when it fails, the answer is null.
 *
 * @param onError What to do then. A text, like "Couldn't load the recipes", is shown in a toast together with the
 * reason. A function gets the code of the error, to show it in another way. Left out, the user isn't told.
 */
export async function request<Response>(
    options: RequestOptions,
    onError?: string | ErrorHandler
): Promise<Response | null> {
    const signal = typeof onError === "function" ? onError.signal : undefined
    const answer = await send<Response>(options, signal)

    if ("data" in answer) return answer.data
    if (signal?.aborted) return null

    if (__DEV__) console.warn(`${options.method ?? "GET"} ${options.url} failed: ${answer.code}`, answer.message)
    if (typeof onError === "string") showError(onError, answer.code)
    else onError?.(answer.code)
    return null
}

type Answer<Data> = { data: Data } | { code: AppErrorCode; message?: string }

async function send<Data>(options: RequestOptions, signal?: AbortSignal): Promise<Answer<Data>> {
    const { url, method = "GET", body, params, timeout = TIMEOUT_MS } = options
    const isForm = body instanceof FormData
    const { id, user } = getSession()

    const headers: Record<string, string> = { Authorization: env.apiKey, "X-Session-ID": id }
    // Escaped, since a header can't have every character.
    if (user) headers["X-User"] = encodeURIComponent(user)
    if (body && !isForm) headers["Content-Type"] = "application/json"

    const controller = new AbortController()
    const stop = () => controller.abort()
    let isTooLate = false
    const timer = setTimeout(() => {
        isTooLate = true
        stop()
    }, timeout)
    signal?.addEventListener("abort", stop)
    if (signal?.aborted) stop()

    try {
        const response = await fetch(toUrl(url, params), {
            method,
            headers,
            body: isForm ? body : body ? JSON.stringify(body) : undefined,
            signal: controller.signal,
        })
        // A proxy in front of the server answers with a page instead.
        const answer = await response.json().catch(() => null)

        if (response.ok && answer) return { data: answer.data }
        return { code: toErrorCode(response.status, answer?.code), message: answer?.error }
    } catch (error) {
        return { code: isTooLate ? "timeout" : "offline", message: String(error) }
    } finally {
        clearTimeout(timer)
        signal?.removeEventListener("abort", stop)
    }
}

/** Parameters without a value are left out. */
export function toUrl(path: string, params: Record<string, unknown> = {}) {
    const query = Object.entries(params)
        .flatMap(([name, value]) => (Array.isArray(value) ? value : [value]).map((item) => [name, item]))
        .filter(([, value]) => value !== undefined && value !== null)
        .map((pair) => pair.map((part) => encodeURIComponent(String(part))).join("="))
        .join("&")

    const base = `${env.apiGateway.replace(/\/$/, "")}/${path.replace(/^\//, "")}`
    return query ? `${base}?${query}` : base
}
