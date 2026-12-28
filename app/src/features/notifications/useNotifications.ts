import { useState } from "react"
import { notificationsClient } from "@/features/notifications/api"
import { registerForPush } from "@/features/notifications/registerForPush"
import { useNotificationsStore } from "@/features/notifications/useNotificationsStore"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import { showError } from "@/lib/toast"
import { User } from "@/types"
import { NotificationType } from "@/types/generated/models/notification_type"

const TYPES: NotificationType[] = ["added", "timed", "removed"]

// Several products can change at the same moment.
let pushing = false

// Plain function (no hook) so callers like list rows don't subscribe to any store.
export async function pushNotification(type: NotificationType) {
    const { user } = useSettingsStore.getState()
    const { notificationPushed, setNotificationPushed } = useNotificationsStore.getState()

    if (!user || notificationPushed || pushing) return

    pushing = true
    if (await notificationsClient.pushNotification(type, user)) setNotificationPushed(true)
    pushing = false
}

/** Gives false when it failed, and tells the user. */
async function unsubscribe(user: User, type: NotificationType) {
    const { expoToken } = useNotificationsStore.getState().subscribedNotifications
    if (!expoToken) return true

    let isGone = false
    const deleted = await notificationsClient.deleteNotification(user, type, expoToken, (code) => {
        // Not subscribed on the server either, so it is off already.
        isGone = code === "not_found"
        if (!isGone) showError("Couldn't turn off the notification", code)
    })
    return !!deleted || isGone
}

/** The notification switches in the settings. */
export function useNotifications() {
    const user = useSettingsStore((state) => state.user)
    const { subscribedNotifications, updateSubscribed } = useNotificationsStore()

    // On, before any type is picked.
    const [manualMaster, setManualMaster] = useState(false)
    const masterEnabled = manualMaster || TYPES.some((type) => subscribedNotifications[type])

    const toggleMaster = async (value: boolean) => {
        if (!user) return
        setManualMaster(value)

        if (value) {
            const token = await registerForPush()
            if (token) updateSubscribed({ expoToken: token })
            else setManualMaster(false)
            return
        }

        const subscribed = TYPES.filter((type) => subscribedNotifications[type])
        const results = await Promise.all(subscribed.map((type) => unsubscribe(user, type)))
        // The ones that failed stay on.
        subscribed.forEach((type, index) => results[index] && updateSubscribed({ [type]: false }))
        if (results.every(Boolean)) updateSubscribed({ expoToken: null })
    }

    const subscribeTo = async (user: User, type: NotificationType) => {
        const token = subscribedNotifications.expoToken ?? (await registerForPush())
        if (!token) return false

        updateSubscribed({ expoToken: token })
        return !!(await notificationsClient.createNotification({ user, type, token }))
    }

    const toggle = async (type: NotificationType) => {
        if (!user) return

        // The switch moves right away, and goes back when it failed.
        const subscribe = !subscribedNotifications[type]
        updateSubscribed({ [type]: subscribe })

        const isDone = subscribe ? await subscribeTo(user, type) : await unsubscribe(user, type)
        if (!isDone) updateSubscribed({ [type]: !subscribe })
    }

    return {
        states: { masterEnabled, subscribedNotifications },
        actions: { toggleMaster, toggle },
    }
}
