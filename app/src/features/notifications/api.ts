import { request } from "@/lib/http"
import { User } from "@/types"
import {
    CreateNotificationRequest,
    CreateNotificationResponse,
    DeleteUserNotificationResponse,
    GetUserNotificationsResponse,
    PushUserNotificationByTypeRequest,
    PushUserNotificationByTypeResponse,
} from "@/types/generated/contracts/notifications"
import { NotificationType } from "@/types/generated/models/notification_type"

const NOTIFICATIONS_PATH = "notifications"

export const notificationsClient = {
    getUserNotifications: (user: User) =>
        request<GetUserNotificationsResponse>(
            { url: `${NOTIFICATIONS_PATH}/users/${user}` },
            "Failed to get subscribed notifications"
        ),

    createNotification: (body: CreateNotificationRequest) =>
        request<CreateNotificationResponse>(
            { url: NOTIFICATIONS_PATH, method: "POST", body },
            "Failed to subscribe to notification"
        ),

    deleteNotification: (user: User, type: NotificationType) =>
        request<DeleteUserNotificationResponse>(
            { url: `${NOTIFICATIONS_PATH}/${user}/${type}`, method: "DELETE" },
            "Failed to unsubscribe notification"
        ),

    /** Tells the others that `user` changed the list. */
    pushNotification: (type: NotificationType, user: User) => {
        const body: PushUserNotificationByTypeRequest = { env: __DEV__ ? "dev" : "prod" }

        return request<PushUserNotificationByTypeResponse>(
            { url: `${NOTIFICATIONS_PATH}/push/${type}/${user}`, method: "POST", body },
            "Failed to push notification"
        )
    },
}
