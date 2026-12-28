import { ErrorHandler, request } from "@/lib/http"
import { User } from "@/types"
import {
    CreateNotificationRequest,
    CreateNotificationResponse,
    DeleteUserNotificationRequest,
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
            "Couldn't load your notifications"
        ),

    createNotification: (body: CreateNotificationRequest) =>
        request<CreateNotificationResponse>(
            { url: NOTIFICATIONS_PATH, method: "POST", body },
            "Couldn't turn on the notification"
        ),

    /** Only on the phone with this token. */
    deleteNotification: (user: User, type: NotificationType, token: string, onError: ErrorHandler) =>
        request<DeleteUserNotificationResponse>(
            {
                url: `${NOTIFICATIONS_PATH}/${user}/${type}`,
                method: "DELETE",
                body: { token } satisfies DeleteUserNotificationRequest,
            },
            onError
        ),

    /** Tells the others that `user` changed the list. The list is changed anyway, so this may fail quietly. */
    pushNotification: (type: NotificationType, user: User) => {
        const body: PushUserNotificationByTypeRequest = { env: __DEV__ ? "dev" : "prod" }

        return request<PushUserNotificationByTypeResponse>({
            url: `${NOTIFICATIONS_PATH}/push/${type}/${user}`,
            method: "POST",
            body,
        })
    },
}
