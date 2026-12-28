import { API_GATEWAY, API_KEY } from "@env"
import axios from "axios"
import qs from "qs"
import { AppErrorCode, toErrorCode } from "@/lib/errors"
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
    { url, method = "GET", body, params, timeout = TIMEOUT_MS }: RequestOptions,
    onError?: string | ErrorHandler
): Promise<Response | null> {
    const { id, user } = getSession()
    const headers: Record<string, string> = { Authorization: API_KEY, "X-Session-ID": id }
    // Escaped, since a header can't have every character.
    if (user) headers["X-User"] = encodeURIComponent(user)
    if (!(body instanceof FormData)) headers["Content-Type"] = "application/json"

    try {
        const response = await axios({
            baseURL: API_GATEWAY,
            url,
            method,
            params,
            headers,
            data: body,
            timeout,
            signal: typeof onError === "function" ? onError.signal : undefined,
            paramsSerializer: (values) => qs.stringify(values, { arrayFormat: "repeat" }),
        })
        return response.data.data as Response
    } catch (error) {
        if (axios.isCancel(error)) return null

        const code = toErrorCode(error)
        // Not the whole error: that holds the API key.
        if (__DEV__) console.warn(`${method} ${url} failed: ${code}`, readMessage(error))

        if (typeof onError === "string") showError(onError, code)
        else onError?.(code)
        return null
    }
}

/** What the server says about it, for the console. */
const readMessage = (error: unknown) =>
    (axios.isAxiosError(error) && error.response?.data?.error) || (error instanceof Error ? error.message : error)
