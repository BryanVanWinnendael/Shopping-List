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
