import { httpRequest } from "./httpHelper"
import { User } from "@/types"
import { GetSuggestionsResponse, RecordAddedProductRequest } from "@/types/generated/contracts/suggestions"

const SUGGESTIONS_PATH = "products/suggestions"

// The products service does the same in suggestions.service.go.
const AMOUNT_PATTERN = /^(\d+(?:[.,/]\d+)?(?:\s*(?:x|kg|g|gr|l|dl|cl|ml|st|stuks?|pcs)\s+|\s+))([a-z\u00C0-\u024F].*)$/i

/** "2 kg apples" as "2 kg " and "apples". */
export function splitAmount(product: string) {
    const name = product.trim().replace(/\.$/, "").trim()
    const match = name.match(AMOUNT_PATTERN)
    return match ? { amount: match[1], name: match[2] } : { amount: "", name }
}

/** The same for "2 kg Apples" and "apples". */
export const toProductKey = (product: string) => splitAmount(product).name.toLowerCase()

/** The day on this phone, as YYYY-MM-DD: "every Monday" is about the user's own Monday. */
const getToday = () => {
    const now = new Date()
    const pad = (value: number) => String(value).padStart(2, "0")
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

// Suggestions are an extra: without them the list works as always, so no error toasts here.

const getSuggestions = async (user: User): Promise<GetSuggestionsResponse | null> => {
    try {
        const response = await httpRequest<GetSuggestionsResponse>({
            url: `${SUGGESTIONS_PATH}/users/${encodeURIComponent(user)}`,
            method: "GET",
            params: { date: getToday() },
        })

        return response.data
    } catch {
        return null
    }
}

const recordProduct = async (user: User, product: string) => {
    const request: RecordAddedProductRequest = { user, product, date: getToday() }

    try {
        await httpRequest({ url: SUGGESTIONS_PATH, method: "POST", body: request })
    } catch {}
}

export const suggestionsClient = {
    getSuggestions,
    recordProduct,
}
