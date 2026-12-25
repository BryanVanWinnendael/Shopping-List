import { Theme } from "@/types"

export const THEMES: { key: Theme; label: string }[] = [
    { key: "light", label: "Light" },
    { key: "dark", label: "Dark" },
    { key: "true dark", label: "True Dark" },
]

export type TintKey = "mint" | "sky" | "lilac" | "butter" | "peach"

export type Palette = {
    background: string // the ground every screen sits on (warm cream in light)
    surface: string // cards, rows and floating controls
    secondaryBackground: string // quiet fills: chips, inputs, ghost buttons, pressed rows
    groupedBackground: string // Settings-style screens
    groupedCell: string // cells on a grouped screen
    separator: string
    opaqueSeparator: string
    label: string
    secondaryLabel: string
    strongLabel: string // between label and secondaryLabel, for dense body text
    red: string
    redSoft: string
    // Five soft fields, each with one job (see DESIGN.md), plus a solid dot per field.
    tints: Record<TintKey, string>
    dots: Record<TintKey, string>
    scrim: string // dims the main screen while the drawer is open
}

// Garden palette, shared with Plouto: light is the home appearance (cream
// ground, white cards, warm ink); dark keeps a warm near-black ground; true
// dark is the OLED variant. Hex values so they mix with alpha suffixes and
// can be handed to Reanimated.
export const GARDEN_PALETTE: Record<Theme, Palette> = {
    light: {
        background: "#FBF7F0",
        surface: "#FFFFFF",
        secondaryBackground: "#F3EEE5",
        groupedBackground: "#FBF7F0",
        groupedCell: "#FFFFFF",
        separator: "#ECE5D8",
        opaqueSeparator: "#DCD3C4",
        label: "#1F2A22",
        secondaryLabel: "#626A60",
        strongLabel: "#3A453C",
        red: "#C2452F",
        redSoft: "#FBE3DC",
        tints: { mint: "#DCF1E2", sky: "#DDEBF8", lilac: "#EAE3F8", butter: "#FBEFC8", peach: "#FCE4D4" },
        dots: { mint: "#3FA36B", sky: "#5B9BD5", lilac: "#9B82D3", butter: "#E3AE3C", peach: "#F08A6C" },
        scrim: "#1F2A22",
    },
    dark: {
        background: "#120F10",
        surface: "#1F1B1C",
        secondaryBackground: "#2B2627",
        groupedBackground: "#120F10",
        groupedCell: "#1F1B1C",
        separator: "#2A2526",
        opaqueSeparator: "#3A3435",
        label: "#F6F1EA",
        secondaryLabel: "#ABA49C",
        strongLabel: "#DDD6CD",
        red: "#FF7A66",
        redSoft: "#3A1F1A",
        tints: { mint: "#17291F", sky: "#16222F", lilac: "#231E31", butter: "#2A2414", peach: "#2E2019" },
        dots: { mint: "#5CC48A", sky: "#6FA9DE", lilac: "#A993DC", butter: "#E9BC55", peach: "#F49A7E" },
        scrim: "#000000",
    },
    "true dark": {
        background: "#000000",
        surface: "#141213",
        secondaryBackground: "#211E1F",
        groupedBackground: "#000000",
        groupedCell: "#141213",
        separator: "#221F20",
        opaqueSeparator: "#332E2F",
        label: "#F6F1EA",
        secondaryLabel: "#ABA49C",
        strongLabel: "#DDD6CD",
        red: "#FF7A66",
        redSoft: "#331A15",
        tints: { mint: "#10221A", sky: "#0F1A26", lilac: "#1B1628", butter: "#211C0D", peach: "#26190F" },
        dots: { mint: "#5CC48A", sky: "#6FA9DE", lilac: "#A993DC", butter: "#E9BC55", peach: "#F49A7E" },
        scrim: "#000000",
    },
}
