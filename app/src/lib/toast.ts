import Toast from "react-native-toast-message"
import { AppErrorCode, explainError } from "@/lib/errors"

// Without a connection everything fails at once. One toast says enough.
const REPEAT_AFTER_MS = 3000
let lastError: { code: AppErrorCode; at: number } | null = null

export const showSuccess = (title: string) => {
    lastError = null
    Toast.show({ type: "success", text1: title })
}

/** Stays until another toast takes its place, so always show how it ended. */
export const showProgress = (title: string) => {
    lastError = null
    Toast.show({ type: "success", text1: `${title}...`, autoHide: false })
}

/** Tells what didn't work, and why: "Couldn't save the recipe", with the explanation of the error under it. */
export const showError = (title: string, code: AppErrorCode) => {
    const now = Date.now()
    if (lastError?.code === code && now - lastError.at < REPEAT_AFTER_MS) return

    lastError = { code, at: now }
    Toast.show({ type: "error", text1: title, text2: explainError(code) })
}

export const UNDO_MS = 6000

/** Says what is gone, with a button to get it back. */
export const showUndo = (title: string, onUndo: () => void) => {
    lastError = null
    Toast.show({ type: "undo", text1: title, visibilityTime: UNDO_MS, props: { onUndo } })
}

export const hideToast = () => Toast.hide()

/** For what goes wrong on the phone itself. */
export const showProblem = (title: string, explanation?: string) => {
    lastError = null
    Toast.show({ type: "error", text1: title, text2: explanation })
}
