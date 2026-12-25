import { isAxiosError } from "axios"
import { ErrorCode } from "@/types/generated/models/error_code"

/** What the server answered, or why there was no answer. */
export type AppErrorCode = ErrorCode | "offline" | "rate_limited"

/** What the user is told about each error: what is going on, and what to do about it. */
const EXPLANATIONS: Record<AppErrorCode, string> = {
    offline: "Can't reach the server. Check your internet connection.",
    timeout: "The server takes too long to answer. Try again in a moment.",
    unavailable: "The server isn't available right now. Try again in a moment.",
    website_unavailable: "The recipe website isn't working right now. Try again later.",
    internal: "Something went wrong on the server. Try again in a moment.",
    rate_limited: "That was a bit too fast. Wait a moment and try again.",
    unauthorized: "The server doesn't accept this version of the app. Try updating it.",
    not_found: "It isn't there anymore.",
    invalid_request: "The server couldn't use this. Check it and try again.",
    invalid_image: "This photo can't be used. Try another one.",
    too_large: "This is too large. Try a smaller photo.",
}

/** For answers without a code, such as those of a proxy in front of the server. */
const CODES_BY_STATUS: Record<number, AppErrorCode> = {
    401: "unauthorized",
    403: "unauthorized",
    404: "not_found",
    408: "timeout",
    413: "too_large",
    415: "invalid_image",
    429: "rate_limited",
    502: "unavailable",
    503: "unavailable",
    504: "timeout",
}

const isKnown = (code: unknown): code is AppErrorCode => typeof code === "string" && code in EXPLANATIONS

/** The code for anything that a request can throw. */
export function toErrorCode(error: unknown): AppErrorCode {
    if (!isAxiosError(error)) return "internal"

    const { response } = error
    if (!response) return error.code === "ECONNABORTED" || error.code === "ETIMEDOUT" ? "timeout" : "offline"

    const code = response.data?.code
    if (isKnown(code)) return code
    return CODES_BY_STATUS[response.status] ?? (response.status >= 500 ? "internal" : "invalid_request")
}

export const explainError = (code: AppErrorCode) => EXPLANATIONS[code]
