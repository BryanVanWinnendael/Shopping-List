import { request } from "@/lib/http"
import { User } from "@/types"
import { GetSuggestionsResponse, RecordAddedProductRequest } from "@/types/generated/contracts/suggestions"

const SUGGESTIONS_PATH = "products/suggestions"

/** The day on this phone, as YYYY-MM-DD: "every Monday" is about the user's own Monday. */
const getToday = () => {
    const now = new Date()
    const pad = (value: number) => String(value).padStart(2, "0")
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

// Suggestions are an extra: without them the list works as always, so the user isn't told when it fails.
export const suggestionsClient = {
    getSuggestions: (user: User) =>
        request<GetSuggestionsResponse>({
            url: `${SUGGESTIONS_PATH}/users/${encodeURIComponent(user)}`,
            params: { date: getToday() },
        }),

    recordProduct: (user: User, product: string) => {
        const body: RecordAddedProductRequest = { user, product, date: getToday() }
        return request({ url: SUGGESTIONS_PATH, method: "POST", body })
    },
}
