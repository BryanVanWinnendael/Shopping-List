import { useEffect } from "react"
import * as Network from "expo-network"
import { showProblem } from "@/lib/toast"

/** Tells once that the internet is gone. */
export function useOfflineToast() {
    useEffect(() => {
        let wasOnline = true

        const subscription = Network.addNetworkStateListener(({ isConnected, isInternetReachable }) => {
            // Undefined means that the phone doesn't know yet.
            const isOnline = isConnected !== false && isInternetReachable !== false
            if (wasOnline && !isOnline) showProblem("No internet connection", "Your shopping list still works.")
            wasOnline = isOnline
        })
        return () => subscription.remove()
    }, [])
}
