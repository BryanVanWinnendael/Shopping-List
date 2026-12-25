import { Alert, Linking } from "react-native"
import * as Notifications from "expo-notifications"
import { showProblem } from "@/lib/toast"

const { DENIED, GRANTED } = Notifications.PermissionStatus

/** Asks for permission if needed. Gives the push token of this phone, or null. */
export async function registerForPush() {
    try {
        const current = await Notifications.getPermissionsAsync()
        const isProvisional = current.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL
        let status = isProvisional ? GRANTED : current.status

        if (status === DENIED) {
            Alert.alert("Enable Notifications", "To receive notifications, please enable them in Settings.", [
                { text: "Cancel", style: "cancel" },
                { text: "Open Settings", onPress: () => Linking.openSettings() },
            ])
            return null
        }

        if (status !== GRANTED) status = (await Notifications.requestPermissionsAsync()).status
        if (status !== GRANTED) throw new Error("No permission for notifications")

        return (await Notifications.getExpoPushTokenAsync()).data
    } catch {
        showProblem("Couldn't turn on notifications", "Check that they are allowed in the settings of your phone.")
        return null
    }
}
