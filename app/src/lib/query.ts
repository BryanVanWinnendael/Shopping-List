import { QueryClient } from "@tanstack/react-query"
import { AppErrorCode } from "@/lib/errors"
import { ErrorHandler } from "@/lib/http"

/** Why a query has no answer. */
export class RequestError extends Error {
    constructor(readonly code: AppErrorCode) {
        super(code)
    }
}

/** Trying again can help. Not after a timeout: the user has waited long enough by then. */
const isTemporary = (error: Error) =>
    error instanceof RequestError && (error.code === "unavailable" || error.code === "offline")

/**
 * What the server answered, for every screen. A query loads again when a screen opens, and until then shows what it
 * had. The key has everything the answer depends on, such as the user.
 */
export const queryClient = new QueryClient({
    defaultOptions: {
        queries: { retry: (failures, error) => failures < 1 && isTemporary(error), retryDelay: 1000 },
    },
})

/**
 * For the function of a query, which has to throw when it fails, unlike the API clients.
 *
 * @param signal Of the query. It stops the request when nobody waits for it anymore.
 */
export async function orThrow<T>(signal: AbortSignal, ask: (onError: ErrorHandler) => Promise<T | null>): Promise<T> {
    let code: AppErrorCode = "internal"
    const onError: ErrorHandler = (reason) => (code = reason)
    onError.signal = signal

    const answer = await ask(onError)
    if (answer === null) throw new RequestError(code)
    return answer
}
