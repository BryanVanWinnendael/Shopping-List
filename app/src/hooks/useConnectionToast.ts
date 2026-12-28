import { useEffect } from "react"
import * as Network from "expo-network"
import { showProblem, showSuccess } from "@/lib/toast"

/** Tells once that the internet is gone, and once that it is back. */
export function useConnectionToast() {
    useEffect(() => {
        let wasOnline = true

        const update = ({ isConnected, isInternetReachable }: Network.NetworkState) => {
            // Undefined means that the phone doesn't know yet.
            const isOnline = isConnected !== false && isInternetReachable !== false
            if (isOnline === wasOnline) return

            wasOnline = isOnline
            if (isOnline) showSuccess("Back online")
            else showProblem("No internet connection", "Your shopping list still works.")
        }

        // The listener only hears changes, and the app can also open without internet.
        Network.getNetworkStateAsync().then(update, () => {})
        const subscription = Network.addNetworkStateListener(update)
        return () => subscription.remove()
    }, [])
}
