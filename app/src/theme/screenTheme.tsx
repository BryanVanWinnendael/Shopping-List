import { createContext, ReactNode, useLayoutEffect, useState } from "react"
import { useIsFocused } from "expo-router"
import { createStore, StoreApi } from "zustand"
import { VisibleContext } from "@/components/visibleContext"
import { SettingsState, useSettingsStore } from "@/features/settings/useSettingsStore"

type SettingsSource = Pick<StoreApi<SettingsState>, "getState" | "getInitialState" | "subscribe">

/** Where useThemes reads the settings: the store itself, or inside a drawer screen the copy of that screen. */
export const ThemeSourceContext = createContext<SettingsSource>(useSettingsStore)

// Long enough to never get in the way while someone tries one theme after the other.
const QUIET_MS = 2000
const BETWEEN_SCREENS_MS = 150

const waiting = new Set<() => void>()
let timer: ReturnType<typeof setTimeout> | undefined

function updateNext() {
    const [update] = waiting
    if (!update) return

    waiting.delete(update)
    update()
    timer = setTimeout(updateNext, BETWEEN_SCREENS_MS)
}

/** Updates the hidden screens one by one, once the settings have been left alone for a moment. */
function updateLater(update: () => void) {
    waiting.add(update)
    clearTimeout(timer)
    timer = setTimeout(updateNext, QUIET_MS)
}

/**
 * Every opened drawer screen stays mounted, and drawing them all again made a
 * theme switch slower with each screen. A hidden screen therefore keeps its old
 * colors for a while. It gets the new ones when it is opened, before it shows,
 * or a moment after the switch.
 */
export function ScreenTheme({ children }: { children: ReactNode }) {
    const focused = useIsFocused()
    const [screen] = useState(() => createStore<SettingsState>(() => useSettingsStore.getState()))

    useLayoutEffect(() => {
        const update = () => screen.setState(useSettingsStore.getState(), true)

        if (focused) {
            update()
            return useSettingsStore.subscribe(update)
        }

        const unsubscribe = useSettingsStore.subscribe(() => updateLater(update))
        return () => {
            unsubscribe()
            waiting.delete(update)
        }
    }, [focused, screen])

    return (
        <VisibleContext.Provider value={focused}>
            <ThemeSourceContext.Provider value={screen}>{children}</ThemeSourceContext.Provider>
        </VisibleContext.Provider>
    )
}
