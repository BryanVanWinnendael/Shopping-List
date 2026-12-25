import { AppState } from "react-native"
import * as Haptics from "expo-haptics"
import { create } from "zustand"
import { cancelTimerNotification, notifyTimer } from "@/features/cooking/timerNotifications"

export type Timer = {
    id: string
    /** The title of the recipe. */
    recipe: string
    /** Which step it belongs to, counted from 0. */
    step: number
    seconds: number
    /** In milliseconds. Counting down to a moment also works while the phone sleeps. */
    endsAt: number
}

type TimersState = {
    timers: Record<string, Timer>
    startTimer: (timer: Omit<Timer, "endsAt">) => void
    stopTimer: (id: string) => void
    /** Takes away the ones that are done. */
    clearDone: () => void
}

/** Later than this, the app was in the background and the notification told it already. */
const LATE_MS = 2000

const alarms = new Map<string, ReturnType<typeof setTimeout>>()

export const isDone = (timer: Timer) => timer.endsAt <= Date.now()

export const useTimersStore = create<TimersState>((set, get) => ({
    timers: {},

    startTimer: (started) => {
        const timer: Timer = { ...started, endsAt: Date.now() + started.seconds * 1000 }
        set({ timers: { ...get().timers, [timer.id]: timer } })

        clearTimeout(alarms.get(timer.id))
        const buzz = () => {
            if (AppState.currentState !== "active" || Date.now() - timer.endsAt > LATE_MS) return
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
        }
        alarms.set(timer.id, setTimeout(buzz, started.seconds * 1000))

        // Stopped or started again while the user was answering the question for permission.
        void notifyTimer(timer, () => get().timers[timer.id] === timer)
    },

    stopTimer: (id) => {
        const { [id]: _, ...others } = get().timers
        set({ timers: others })

        clearTimeout(alarms.get(id))
        alarms.delete(id)
        void cancelTimerNotification(id)
    },

    clearDone: () => {
        for (const timer of Object.values(get().timers)) if (isDone(timer)) get().stopTimer(timer.id)
    },
}))
