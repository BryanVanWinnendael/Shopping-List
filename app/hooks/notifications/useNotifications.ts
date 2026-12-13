import { useState } from "react"
import { useSettingsStore } from "@/stores/useSettingsStore"
import { notificationsClient, registerForPush } from "@/lib/notifications"
import { useNotificationsStore } from "@/stores/useNotificationsStore"
import { NotificationType } from "@/types/generated/models/notification_type"

// Plain function (no hook) so callers like list rows don't subscribe to any store.
export async function pushNotification(type: NotificationType) {
    const user = useSettingsStore.getState().user
    const { notificationPushed, setNotificationPushed } = useNotificationsStore.getState()

    if (!user || notificationPushed) return
    const response = await notificationsClient.pushNotification(type, user)
    if (response) {
        setNotificationPushed(true)
    }
}

export function useNotifications() {
    const setSubscribedNotifications = useNotificationsStore((state) => state.setSubscribedNotifications)
    const subscribedNotifications = useNotificationsStore((state) => state.subscribedNotifications)
    const user = useSettingsStore((state) => state.user)

    const [manualMaster, setManualMaster] = useState(false)
    const anySubscribed =
        subscribedNotifications.timed || subscribedNotifications.added || subscribedNotifications.removed
    const masterEnabled = manualMaster || anySubscribed

    // Merge into the latest store state, not this render's snapshot: toggle() calls
    // this twice across an await, and the second call used to undo the first.
    const updateNotifications = (data: Partial<typeof subscribedNotifications>) => {
        setSubscribedNotifications({ ...useNotificationsStore.getState().subscribedNotifications, ...data })
    }

    const toggleMaster = async (value: boolean) => {
        if (!user) return
        setManualMaster(value)

        if (value) {
            const token = await registerForPush()
            if (token) {
                updateNotifications({ expoToken: token })
            } else setManualMaster(false)
            return
        }

        const keys: NotificationType[] = ["added", "timed", "removed"]

        await Promise.all([
            ...keys
                .filter((k) => subscribedNotifications[k])
                .map((k) => notificationsClient.deleteNotification(user, k)),
            notificationsClient.deleteNotification(user, "general"),
        ])

        updateNotifications({
            added: false,
            timed: false,
            removed: false,
            expoToken: null,
        })
    }

    const toggle = async (key: NotificationType) => {
        const newValue = !subscribedNotifications[key]
        updateNotifications({ [key]: newValue })

        let token = subscribedNotifications.expoToken

        if (newValue) {
            if (!token) {
                token = await registerForPush()
                if (token) updateNotifications({ expoToken: token })
            }

            if (token && user) {
                await notificationsClient.createNotification({
                    user,
                    type: key,
                    token,
                })
            }
        } else if (user) {
            await notificationsClient.deleteNotification(user, key)
        }
    }

    return {
        states: {
            masterEnabled,
            subscribedNotifications,
        },
        actions: {
            toggleMaster,
            toggle,
        },
    }
}
