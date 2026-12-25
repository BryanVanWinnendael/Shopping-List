// Splits a leading amount off an ingredient name: "500 g flour" -> 500, "g", "flour".
// Returns null when the name carries no usable amount.
function parseAmount(raw: string): { value: number; unit: string; name: string } | null {
    const match = raw.trim().match(/^(\d+(?:[.,]\d+)?(?:\s+\d+\s*\/\s*\d+)?|\d+\s*\/\s*\d+)\s*([a-zA-Z]*)\s+(.+)$/)

    if (!match) return null

    const [, amountText, unit, name] = match

    let value: number
    const mixed = amountText.match(/^(\d+(?:[.,]\d+)?)\s+(\d+)\s*\/\s*(\d+)$/)
    const fraction = amountText.match(/^(\d+)\s*\/\s*(\d+)$/)

    if (mixed) {
        const whole = parseFloat(mixed[1].replace(",", "."))
        value = whole + parseFloat(mixed[2]) / parseFloat(mixed[3])
    } else if (fraction) {
        value = parseFloat(fraction[1]) / parseFloat(fraction[2])
    } else {
        value = parseFloat(amountText.replace(",", "."))
    }

    if (!Number.isFinite(value) || !name.trim()) return null

    return { value, unit: unit.trim(), name: name.trim() }
}

const formatAmount = (value: number, unit: string) => {
    const text = String(Math.round(value * 100) / 100)
    return unit ? `${text} ${unit}` : text
}

/** "500 g flour" scaled by 0.5 -> "250 g flour". Names without an amount stay as they are. */
export function scaleIngredientName(raw: string, factor: number) {
    const parsed = parseAmount(raw)

    if (!parsed) return raw.trim()

    return `${formatAmount(parsed.value * factor, parsed.unit)} ${parsed.name}`
}
