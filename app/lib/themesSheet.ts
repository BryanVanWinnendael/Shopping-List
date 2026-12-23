let opener: (() => void) | null = null

/** The Appearance sheet lives in the root layout; this opens it from anywhere. */
export const openThemesSheet = () => opener?.()

export function registerThemesSheet(open: (() => void) | null) {
    opener = open
}
