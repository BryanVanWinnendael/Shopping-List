import { useCallback, useRef, useState } from "react"
import { AppErrorCode } from "@/lib/errors"
import { showError } from "@/lib/toast"

/**
 * The error of what a screen loads. An empty screen shows it with LoadError. A screen that already has something to
 * show keeps that, and gets a toast.
 *
 * @param title What failed, like "Couldn't load the recipes".
 */
export function useLoadError(title: string, isEmpty: boolean) {
    const [error, setError] = useState<AppErrorCode | null>(null)

    const isEmptyRef = useRef(isEmpty)
    isEmptyRef.current = isEmpty

    const onError = useCallback(
        (code: AppErrorCode) => {
            if (isEmptyRef.current) setError(code)
            else showError(title, code)
        },
        [title]
    )
    const clearError = useCallback(() => setError(null), [])

    return { error, onError, clearError }
}
