import { logsClient } from "@/features/logs/api"

// Mistakes in the app show up on the logs page, so nobody has to report them.

/** The app closes after a crash, so the report gets a moment to leave. */
const SEND_MS = 1500
const MAX_LENGTH = 2000

const reported = new WeakSet<Error>()

export async function reportError(error: Error, where: string) {
    // On the phone of a developer the error is on screen already.
    if (__DEV__ || reported.has(error)) return
    reported.add(error)

    const text = `${where}: ${error.message}\n${error.stack ?? ""}`.slice(0, MAX_LENGTH)
    await logsClient.createLog(text, "GET", true)
}

/** Reports what nothing else catches, before the app closes. */
export function reportCrashes() {
    const closeApp = ErrorUtils.getGlobalHandler()

    ErrorUtils.setGlobalHandler((error, isFatal) => {
        const sent = reportError(error, isFatal ? "Crash" : "Error")
        if (!isFatal) return closeApp(error, isFatal)

        const waited = new Promise((resolve) => setTimeout(resolve, SEND_MS))
        void Promise.race([sent, waited]).finally(() => closeApp(error, isFatal))
    })
}
