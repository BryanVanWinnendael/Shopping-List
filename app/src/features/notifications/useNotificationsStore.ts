import { create } from "zustand"
import { notificationsClient } from "@/features/notifications/api"
import { getPushToken } from "@/features/notifications/registerForPush"
import { NotificationSettings } from "@/features/notifications/types"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import { User } from "@/types"

type NotificationsState = {
    /** One push per visit is enough, however many products change. */
    notificationPushed: boolean
    setNotificationPushed: (pushed: boolean) => void

    subscribedNotifications: NotificationSettings
    /** For whoever uses the app now. */
    loadNotifications: () => Promise<void>
    updateSubscribed: (changes: Partial<NotificationSettings>) => void
}

const NOT_SUBSCRIBED: NotificationSettings = { added: false, removed: false, timed: false, expoToken: null }

/** What this user is subscribed to on this phone, as the server knows it. */
const getSubscribedNotifications = async (user: User): Promise<NotificationSettings> => {
    const [all, token] = await Promise.all([notificationsClient.getUserNotifications(user), getPushToken()])
    const subscriptions = all?.filter((subscription) => subscription.token === token)
    if (!subscriptions?.length) return NOT_SUBSCRIBED

    const isSubscribed = (type: string) => subscriptions.some((subscription) => subscription.type === type)

    return {
        added: isSubscribed("added"),
        removed: isSubscribed("removed"),
        timed: isSubscribed("timed"),
        expoToken: token,
    }
}

export const useNotificationsStore = create<NotificationsState>((set) => ({
    notificationPushed: false,
    setNotificationPushed: (notificationPushed) => set({ notificationPushed }),

    subscribedNotifications: NOT_SUBSCRIBED,

    loadNotifications: async () => {
        const { user } = useSettingsStore.getState()
        set({ subscribedNotifications: NOT_SUBSCRIBED })
        if (!user || user === "None") return

        const subscribedNotifications = await getSubscribedNotifications(user)
        // Somebody else can have taken over in the meantime.
        if (useSettingsStore.getState().user === user) set({ subscribedNotifications })
    },

    // Merged into the latest state: a switch changes it twice, with a wait in between.
    updateSubscribed: (changes) =>
        set((state) => ({ subscribedNotifications: { ...state.subscribedNotifications, ...changes } })),
}))
