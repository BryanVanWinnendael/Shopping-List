import {
    Bookmark,
    Bot,
    Lightbulb,
    CookingPot,
    LucideIcon,
    Minus,
    Palette,
    PencilLine,
    Pin,
    Pipette,
    SlidersHorizontal,
    Sparkles,
    SunMoon,
    TrendingUp,
    Undo2,
    WifiOff,
    Zap,
    ZoomIn,
} from "lucide-react-native"
import updates from "@/assets/updates.json"
import { TintKey } from "@/theme/palettes"

/** Add new names here to use them as an `icon` in updates.json. */
const ICONS = {
    assistant: Bot,
    recipe: CookingPot,
    filter: SlidersHorizontal,
    saved: Bookmark,
    pin: Pin,
    zoom: ZoomIn,
    design: Palette,
    theme: SunMoon,
    edit: PencilLine,
    color: Pipette,
    speed: Zap,
    suggestion: Lightbulb,
    offline: WifiOff,
    undo: Undo2,
} satisfies Record<string, LucideIcon>

export const NOTE_TYPES = {
    new: { label: "New", Icon: Sparkles, tint: "mint" },
    improved: { label: "Improved", Icon: TrendingUp, tint: "sky" },
    removed: { label: "Removed", Icon: Minus, tint: "peach" },
} satisfies Record<string, { label: string; Icon: LucideIcon; tint: TintKey }>

export type ReleaseNote = {
    type: keyof typeof NOTE_TYPES
    text: string
    /** The newest release shows its notes with a title and an icon of their own. */
    title?: string
    icon?: keyof typeof ICONS
}

export type Release = {
    version?: string
    /** DD/MM/YYYY */
    date: string
    headline: string
    notes: ReleaseNote[]
}

const MONTHS = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
]

/** Newest first, as in updates.json. */
export const releases = updates as Release[]

export const getNoteIcon = ({ icon, type }: ReleaseNote): LucideIcon => (icon && ICONS[icon]) || NOTE_TYPES[type].Icon

/** "18/10/2026" as "18 October 2026". */
export function formatReleaseDate(date: string) {
    const [day, month, year] = date.split("/").map(Number)
    return `${day} ${MONTHS[month - 1]} ${year}`
}

/** "3.0.0" as "3.0", but "2.1.5" stays whole. */
export const formatVersion = (version: string) => version.replace(/^(\d+\.\d+)\.0$/, "$1")
