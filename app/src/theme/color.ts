type Hsv = { h: number; s: number; v: number }

export function clamp01(value: number) {
    "worklet"
    return Math.min(Math.max(value, 0), 1)
}

/** Red, green and blue from 0 to 255. Reads #RGB, #RRGGBB and #RRGGBBAA. */
function hexToRgb(hex: string) {
    "worklet"
    let value = hex.replace("#", "")
    if (value.length < 6)
        value = value
            .split("")
            .map((digit) => digit + digit)
            .join("")

    const channel = (start: number) => parseInt(value.slice(start, start + 2), 16) || 0
    return { r: channel(0), g: channel(2), b: channel(4) }
}

/** Hue, saturation and brightness, each from 0 to 1. */
export function hexToHsv(hex: string): Hsv {
    "worklet"
    const { r, g, b } = hexToRgb(hex)
    const max = Math.max(r, g, b)
    const range = max - Math.min(r, g, b)

    let h = 0
    if (range > 0) {
        if (max === r) h = ((g - b) / range + 6) % 6
        else if (max === g) h = (b - r) / range + 2
        else h = (r - g) / range + 4
    }

    return { h: h / 6, s: max === 0 ? 0 : range / max, v: max / 255 }
}

/** Values outside 0 to 1 are held at the edge: a color that isn't valid crashes an animated style. */
export function hsvToHex(h: number, s: number, v: number) {
    "worklet"
    const channel = (offset: number) => {
        const k = (offset + h * 6) % 6
        const value = clamp01(v) * (1 - clamp01(s) * Math.max(0, Math.min(k, 4 - k, 1)))
        return Math.round(value * 255)
            .toString(16)
            .padStart(2, "0")
    }

    return `#${channel(5)}${channel(3)}${channel(1)}`.toUpperCase()
}

/** Readable text on a filled color: dark ink on light fills, white on deep ones. */
export function onColor(hex: string) {
    "worklet"
    const { r, g, b } = hexToRgb(hex)
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62 ? "#0E1F15" : "#FFFFFF"
}

type Rgb = { r: number; g: number; b: number }

function rgbToHex({ r, g, b }: Rgb) {
    "worklet"
    return `#${((1 << 24) | (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b)).toString(16).slice(1)}`.toUpperCase()
}

function mixRgb(from: Rgb, to: Rgb, amount: number): Rgb {
    "worklet"
    return {
        r: Math.round(from.r + (to.r - from.r) * amount),
        g: Math.round(from.g + (to.g - from.g) * amount),
        b: Math.round(from.b + (to.b - from.b) * amount),
    }
}

function luminance({ r, g, b }: Rgb) {
    "worklet"
    const linear = (channel: number) => {
        const value = channel / 255
        return value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4)
    }

    return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
}

/** `amount` 0 gives the first color, 1 the second. */
export function mixColors(from: string, to: string, amount: number) {
    "worklet"
    return rgbToHex(mixRgb(hexToRgb(from), hexToRgb(to), amount))
}

/** WCAG contrast ratio, from 1 (the same) to 21 (black on white). */
export function contrast(first: string, second: string) {
    "worklet"
    const a = luminance(hexToRgb(first))
    const b = luminance(hexToRgb(second))
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

const PUSH_STEP = 0.05

/** Moves a color towards another one, in small steps, until it stands out on every field. */
export function pushUntil(color: string, towards: string, fields: string[], ratio: number) {
    "worklet"
    const from = hexToRgb(color)
    const to = hexToRgb(towards)

    // Only the darkest and the lightest field matter: anything that stands out
    // on both, on the same side, stands out on the ones in between.
    let darkest = 1
    let lightest = 0
    for (const field of fields) {
        const value = luminance(hexToRgb(field))
        if (value < darkest) darkest = value
        if (value > lightest) lightest = value
    }

    const goesDarker = luminance(to) < 0.5
    for (let amount = 0; amount < 1; amount += PUSH_STEP) {
        const next = mixRgb(from, to, amount)
        const value = luminance(next) + 0.05
        const stands = goesDarker ? (darkest + 0.05) / value >= ratio : value / (lightest + 0.05) >= ratio
        if (stands) return rgbToHex(next)
    }
    return towards
}
