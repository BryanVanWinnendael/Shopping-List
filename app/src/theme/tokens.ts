import { Platform } from "react-native"

// Garden green: the one action color. Dark appearances swap it for the
// lighter GARDEN_GREEN_DARK so it keeps its contrast (see useThemes).
export const DEFAULT_ACOLOR = "#237A4E"
export const GARDEN_GREEN_DARK = "#5CC48A"
// The previous default (iOS systemBlue). A stored copy of it means the user
// never picked a color, so it is migrated to the new default on load.
export const LEGACY_DEFAULT_ACOLOR = "#007AFF"

// Ready-made picks: strong enough for white text, soft enough for the garden look.
export const COLOR_PRESETS = [
    { name: "Garden green", hex: DEFAULT_ACOLOR },
    { name: "Teal", hex: "#1F8583" },
    { name: "Sky blue", hex: "#3478BD" },
    { name: "Indigo", hex: "#4F5FC9" },
    { name: "Violet", hex: "#7E5BC2" },
    { name: "Plum", hex: "#A4478F" },
    { name: "Rose", hex: "#D14D72" },
    { name: "Tomato", hex: "#C2452F" },
    { name: "Orange", hex: "#D2622A" },
    { name: "Honey", hex: "#B87A0E" },
    { name: "Olive", hex: "#6B7F2A" },
    { name: "Slate", hex: "#56635B" },
] as const

// Backgrounds and cards for custom themes: six light ones, six dark ones.
export const GROUND_PRESETS = [
    { name: "Cream", hex: "#FBF7F0" },
    { name: "Cloud", hex: "#F1F4F8" },
    { name: "Mint", hex: "#E3F3E8" },
    { name: "Sky", hex: "#DFECF8" },
    { name: "Lavender", hex: "#ECE6F8" },
    { name: "Blush", hex: "#FBE6E4" },
    { name: "Charcoal", hex: "#1B1D21" },
    { name: "Forest", hex: "#12241B" },
    { name: "Midnight", hex: "#111C33" },
    { name: "Aubergine", hex: "#231530" },
    { name: "Wine", hex: "#33121F" },
    { name: "Cocoa", hex: "#2A1C14" },
] as const

export const BORDER_RADIUS_S = 12

export const BORDER_RADIUS_M = 18

export const BORDER_RADIUS_L = 24

// Hero cards, sheets and the rounded main screen while the drawer is open.
export const BORDER_RADIUS_XL = 32

export const BORDER_RADIUS_FULL = 999

// SF Pro Rounded: the friendly display voice for titles, buttons and figures.
// Body text stays on the system font.
export const DISPLAY_FONT = Platform.select({ ios: "ui-rounded", default: undefined })

export const SPACING = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 } as const

// Light mode cards lift with one soft, warm shadow. Dark modes use the tonal
// step between ground and surface instead, so no shadow there.
export const CARD_SHADOW = {
    shadowColor: "#5B4A2E",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 14,
    elevation: 2,
} as const

// Floating controls (menu button, FABs, dock bars) sit a little higher.
export const FLOAT_SHADOW = {
    shadowColor: "#5B4A2E",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 4,
} as const

// Shared motion: press feedback, small state changes, and the ease-out curve.
export const MOTION = {
    press: 140,
    state: 200,
    enter: 260,
} as const

// The top of a recipe page. PhotoFlight lands on it, so both use these.
export const PHOTO_HEIGHT = 280
export const PAGE_TITLE = {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "800",
    letterSpacing: -0.6,
} as const

// Shared dock metrics: floating search bars, composer inputs and FABs sit on
// the same grid on every screen (home, recipes, online recipes, search,
// weekly, logs) so they look identical across pages.
export const BAR_HEIGHT = 52
export const FAB_SIZE = 52
export const FAB_ICON_SIZE = 22
export const DOCK_BOTTOM = 24
export const DOCK_SIDE = 24
export const DOCK_GAP = 16
// Right offset for a search bar docked next to one FAB.
export const SEARCH_BAR_RIGHT = DOCK_SIDE + FAB_SIZE + DOCK_GAP // 92
// Right offset for a search bar docked next to two FABs (e.g. recipes filter + create).
export const SEARCH_BAR_RIGHT_DOUBLE = DOCK_SIDE + FAB_SIZE + DOCK_GAP + FAB_SIZE + DOCK_GAP // 160
export const BAR_PADDING_H = 17
export const BAR_FONT_SIZE = 17
// The clear (X) button inside a dock bar.
export const BAR_CLEAR_ICON_SIZE = 18
// Primary action buttons pinned to the bottom of bottom sheets and modals
// (create/update recipe, done, primary/secondary modal actions).
export const SHEET_CTA_HEIGHT = 50
// Composer inputs (home, weekly, edit-product, assistant) render the same
// single-line height as search bars.
export const COMPOSER_MIN_HEIGHT = BAR_HEIGHT
export const COMPOSER_SEND_SIZE = 36
// Round button inside the left end of a composer, centred in its height.
export const COMPOSER_BUTTON_SIZE = 40
export const COMPOSER_BUTTON_INSET = (COMPOSER_MIN_HEIGHT - COMPOSER_BUTTON_SIZE) / 2

// The floating header row (menu button + title pill), positioned from the safe area.
export const HEADER_ROW_TOP = 4
export const HEADER_ROW_HEIGHT = 52
export const HEADER_HEIGHT = 110

// The text size of the products on the list.
export const DEFAULT_FONT_SIZE = 35
export const MIN_FONT_SIZE = 30
export const MAX_FONT_SIZE = 80
