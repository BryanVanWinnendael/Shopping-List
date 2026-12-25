import { Platform } from "react-native"
import * as Notifications from "expo-notifications"
import { formatDuration } from "@/features/cooking/durations"
import type { Timer } from "@/features/cooking/useTimersStore"

const CHANNEL = "timers"
const TIMER_TYPE = "timer"

// Timers also ring while the app is open. Other notifications stay quiet then, like before.
Notifications.setNotificationHandler({
    handleNotification: async ({ request }) => {
        const isTimer = request.content.data?.type === TIMER_TYPE
        return { shouldShowBanner: isTimer, shouldShowList: isTimer, shouldPlaySound: isTimer, shouldSetBadge: false }
    },
})

async function isAllowed() {
    // Android wants the channel first, before it asks.
    if (Platform.OS === "android") {
        await Notifications.setNotificationChannelAsync(CHANNEL, {
            name: "Cooking timers",
            importance: Notifications.AndroidImportance.MAX,
        })
    }

    const current = await Notifications.getPermissionsAsync()
    return current.granted || (current.canAskAgain && (await Notifications.requestPermissionsAsync()).granted)
}

/** Rings when the timer is done, also when the app is closed. Without permission the timer only shows in the app. */
export async function notifyTimer(timer: Timer, isStillRunning: () => boolean) {
    try {
        if (!(await isAllowed()) || !isStillRunning() || timer.endsAt <= Date.now()) return

        // A notification with the same id takes the place of the old one.
        await Notifications.scheduleNotificationAsync({
            identifier: timer.id,
            content: {
                title: `Time's up: ${formatDuration(timer.seconds)}`,
                body: `Step ${timer.step + 1} of ${timer.recipe}`,
                sound: true,
                data: { type: TIMER_TYPE },
            },
            trigger: {
                type: Notifications.SchedulableTriggerInputTypes.DATE,
                date: timer.endsAt,
                channelId: CHANNEL,
            },
        })
        if (!isStillRunning()) await cancelTimerNotification(timer.id)
    } catch (error) {
        if (__DEV__) console.warn("Couldn't schedule the timer", error)
    }
}

export async function cancelTimerNotification(id: string) {
    try {
        await Notifications.cancelScheduledNotificationAsync(id)
        await Notifications.dismissNotificationAsync(id)
    } catch (error) {
        if (__DEV__) console.warn("Couldn't cancel the timer", error)
    }
}
