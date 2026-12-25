import { useState } from "react"
import { notificationsClient } from "@/features/notifications/api"
import { registerForPush } from "@/features/notifications/registerForPush"
import { useNotificationsStore } from "@/features/notifications/useNotificationsStore"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import { NotificationType } from "@/types/generated/models/notification_type"

const TYPES: NotificationType[] = ["added", "timed", "removed"]

// Plain function (no hook) so callers like list rows don't subscribe to any store.
export async function pushNotification(type: NotificationType) {
    const { user } = useSettingsStore.getState()
    const { notificationPushed, setNotificationPushed } = useNotificationsStore.getState()

    if (!user || notificationPushed) return
    if (await notificationsClient.pushNotification(type, user)) setNotificationPushed(true)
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

        await Promise.all(
            TYPES.filter((type) => subscribedNotifications[type]).map((type) =>
                notificationsClient.deleteNotification(user, type)
            )
        )
        updateSubscribed({ added: false, timed: false, removed: false, expoToken: null })
    }

    const toggle = async (type: NotificationType) => {
        const subscribe = !subscribedNotifications[type]
        updateSubscribed({ [type]: subscribe })

        if (!subscribe) {
            if (user) await notificationsClient.deleteNotification(user, type)
            return
        }

        const token = subscribedNotifications.expoToken ?? (await registerForPush())
        if (!token) return

        updateSubscribed({ expoToken: token })
        if (user) await notificationsClient.createNotification({ user, type, token })
    }

    return {
        states: { masterEnabled, subscribedNotifications },
        actions: { toggleMaster, toggle },
    }
}
