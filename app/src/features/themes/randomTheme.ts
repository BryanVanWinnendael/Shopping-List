import { hsvToHex } from "@/theme/color"
import type { ThemeColors } from "@/theme/customTheme"

// Names around the color wheel, starting at red.
const HUE_NAMES = [
    "Rose",
    "Apricot",
    "Honey",
    "Lime",
    "Meadow",
    "Mint",
    "Lagoon",
    "Sky",
    "Ocean",
    "Lavender",
    "Orchid",
    "Berry",
]

// How far the accent sits from the background on the wheel: close, or clearly apart.
const ACCENT_OFFSETS = [0, 0.08, -0.08, 0.33, -0.33, 0.42, 0.5, 0.58]

const between = (min: number, max: number) => min + Math.random() * (max - min)
const pickOne = <T>(items: readonly T[]) => items[Math.floor(Math.random() * items.length)]

/** Colors by chance, but always a soft background with a clear accent. */
export function randomTheme(mode: "light" | "dark" = pickOne(["light", "dark"] as const)) {
    const hue = Math.random()
    const accentHue = (hue + pickOne(ACCENT_OFFSETS) + 1) % 1
    const isLight = mode === "light"

    const colors: ThemeColors = {
        background: isLight
            ? hsvToHex(hue, between(0.05, 0.16), between(0.95, 0.99))
            : hsvToHex(hue, between(0.35, 0.6), between(0.1, 0.2)),
        surface: null,
        accent: isLight
            ? hsvToHex(accentHue, between(0.6, 0.85), between(0.5, 0.75))
            : hsvToHex(accentHue, between(0.45, 0.7), between(0.8, 0.95)),
    }

    const hueName = HUE_NAMES[Math.round(hue * HUE_NAMES.length) % HUE_NAMES.length]
    return { name: `${hueName} ${isLight ? "morning" : "night"}`, colors }
}
