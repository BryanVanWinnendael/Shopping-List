export type Hsv = { h: number; s: number; v: number }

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

export function hsvToHex(h: number, s: number, v: number) {
    "worklet"
    const channel = (offset: number) => {
        const k = (offset + h * 6) % 6
        const value = v * (1 - s * Math.max(0, Math.min(k, 4 - k, 1)))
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
