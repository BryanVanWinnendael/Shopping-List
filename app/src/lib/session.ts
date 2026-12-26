import { AppState } from "react-native"
import uuid from "react-native-uuid"
import { User } from "@/types"

// Who uses the app, and since when. It goes along with every request, so the logs show who did what.

/** Coming back after this long counts as a new session. */
export const SESSION_GAP_MS = 30 * 60 * 1000

let id = uuid.v4()
let user: User | null = null
let leftAt: number | null = null

export function getSession() {
    if (leftAt !== null && Date.now() - leftAt > SESSION_GAP_MS) {
        id = uuid.v4()
        leftAt = null
    }
    return { id, user }
}

/** Somebody else on the same phone starts a session of their own. */
export function setSessionUser(next: User | null) {
    const name = next && next !== "None" ? next : null
    if (user && name !== user) id = uuid.v4()
    user = name
}

AppState.addEventListener("change", (state) => {
    if (state === "background") leftAt = Date.now()
    if (state !== "active") return
    getSession()
    leftAt = null
})
