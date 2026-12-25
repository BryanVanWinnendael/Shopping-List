import { AppState } from "react-native"
import * as Haptics from "expo-haptics"
import uuid from "react-native-uuid"
import { create } from "zustand"
import { startSystemTimer, stopSystemTimer } from "@/features/cooking/systemTimer"
import { cancelTimerNotification, notifyTimer } from "@/features/cooking/timerNotifications"
import { readJson, saveJson } from "@/lib/deviceStorage"

export type Timer = {
    id: string
    /** The title of the recipe. */
    recipe: string
    /** Which step it belongs to, counted from 0. */
    step: number
    seconds: number
    /** In milliseconds. Counting down to a moment also works while the phone sleeps. */
    endsAt: number
    /** What the iPhone calls it. New for every start. */
    systemId: string
}

/** What a step asks for. */
export type NewTimer = Omit<Timer, "endsAt" | "systemId">

type TimersState = {
    timers: Record<string, Timer>
    startTimer: (timer: NewTimer) => void
    stopTimer: (id: string) => void
    /** Takes away the ones that are done. */
    clearDone: () => void
}

/** Later than this, the app was in the background and the notification told it already. */
const LATE_MS = 2000

const STORAGE_KEY = "cooking-timers"

const alarms = new Map<string, ReturnType<typeof setTimeout>>()

export const isDone = (timer: Timer) => timer.endsAt <= Date.now()

/** A buzz in the hand when it is done. */
function buzzLater({ id, endsAt }: Timer) {
    const buzz = () => {
        if (AppState.currentState !== "active" || Date.now() - endsAt > LATE_MS) return
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    }
    clearTimeout(alarms.get(id))
    alarms.set(id, setTimeout(buzz, endsAt - Date.now()))
}

/** A real iPhone timer when that is possible, and otherwise a notification. */
async function ring(timer: Timer, isStillRunning: () => boolean) {
    if (!(await startSystemTimer(timer, isStillRunning))) await notifyTimer(timer, isStillRunning)
}

export const useTimersStore = create<TimersState>((set, get) => ({
    timers: {},

    startTimer: (started) => {
        // The one before may still be ringing.
        const previous = get().timers[started.id]
        if (previous) stopSystemTimer(previous)

        const timer: Timer = { ...started, endsAt: Date.now() + started.seconds * 1000, systemId: uuid.v4() }
        set({ timers: { ...get().timers, [timer.id]: timer } })

        buzzLater(timer)
        // Stopped or started again while the user was answering the question for permission.
        void ring(timer, () => get().timers[timer.id] === timer)
    },

    stopTimer: (id) => {
        const { [id]: stopped, ...others } = get().timers
        set({ timers: others })

        clearTimeout(alarms.get(id))
        alarms.delete(id)
        if (stopped) stopSystemTimer(stopped)
        void cancelTimerNotification(id)
    },

    clearDone: () => {
        for (const timer of Object.values(get().timers)) if (isDone(timer)) get().stopTimer(timer.id)
    },
}))

/** The iPhone keeps counting when the app is closed, so the app has to know its timers when it opens again. */
async function restoreTimers() {
    const saved = await readJson<TimersState["timers"]>(STORAGE_KEY, {}).catch(() => ({}))
    const running = Object.values<Timer>(saved).filter((timer) => !isDone(timer))

    useTimersStore.setState(({ timers }) => ({
        timers: { ...Object.fromEntries(running.map((timer) => [timer.id, timer])), ...timers },
    }))
    running.forEach(buzzLater)
    useTimersStore.subscribe(({ timers }) => void saveJson(STORAGE_KEY, timers))
}

void restoreTimers()
