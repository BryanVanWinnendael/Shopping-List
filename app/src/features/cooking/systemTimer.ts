import { requireOptionalNativeModule } from "expo"
import { formatDuration } from "@/features/cooking/durations"
import type { Timer } from "@/features/cooking/useTimersStore"

type KitchenTimer = {
    /** False before iOS 26. */
    isSupported: boolean
    requestPermission: () => Promise<boolean>
    start: (options: { id: string; seconds: number; title: string; recipe: string; step: number }) => Promise<void>
    stop: (id: string) => void
}

/** From modules/kitchen-timer. Expo Go doesn't have it. */
const kitchenTimer = requireOptionalNativeModule<KitchenTimer>("KitchenTimer")

/**
 * Starts a real iPhone timer: it counts down on the lock screen and rings until it is stopped, also on silent.
 * Gives false when this phone can't or may not do that.
 */
export async function startSystemTimer(timer: Timer, isStillRunning: () => boolean) {
    if (!kitchenTimer?.isSupported) return false

    try {
        if (!(await kitchenTimer.requestPermission())) return false

        // Answering the question for permission can take a while.
        const seconds = (timer.endsAt - Date.now()) / 1000
        if (!isStillRunning() || seconds <= 0) return true

        await kitchenTimer.start({
            id: timer.systemId,
            seconds,
            title: `Time's up: ${formatDuration(timer.seconds)}`,
            recipe: timer.recipe,
            step: timer.step + 1,
        })
        if (!isStillRunning()) stopSystemTimer(timer)
        return true
    } catch (error) {
        if (__DEV__) console.warn("Couldn't start the iPhone timer", error)
        return false
    }
}

export const stopSystemTimer = (timer: Timer) => kitchenTimer?.stop(timer.systemId)
