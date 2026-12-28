import { useEffect, useRef } from "react"
import { AppErrorCode } from "@/lib/errors"
import { RequestError } from "@/lib/query"
import { showError } from "@/lib/toast"

type Query = { data: unknown; error: Error | null; errorUpdateCount: number }

/**
 * The error of what a screen loads. An empty screen shows it with LoadError. A screen that already has something to
 * show keeps that, and gets a toast.
 *
 * @param title What failed, like "Couldn't load the recipes". Left out, there is no toast.
 * @param showsMore The screen has something to show without this.
 */
export function useQueryError(
    { data, error, errorUpdateCount }: Query,
    title?: string,
    showsMore = false
): AppErrorCode | null {
    const code = !error ? null : error instanceof RequestError ? error.code : "internal"
    const isEmpty = data === undefined && !showsMore

    // An error from before this screen opened is old news.
    const told = useRef(errorUpdateCount)

    useEffect(() => {
        if (told.current === errorUpdateCount) return
        told.current = errorUpdateCount
        if (code && title && !isEmpty) showError(title, code)
    }, [errorUpdateCount, code, isEmpty, title])

    return isEmpty ? code : null
}
