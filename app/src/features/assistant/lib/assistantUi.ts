/**
 * A tiny bridge so actions can drive the assistant's own UI (e.g. close the
 * chat after opening a screen). The root layout registers the real handlers.
 */
let closeSheet: (() => void) | null = null

export function registerAssistantSheet(close: (() => void) | null) {
    closeSheet = close
}

export function closeAssistantSheet() {
    closeSheet?.()
}
