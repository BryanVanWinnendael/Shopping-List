import {
    Bookmark,
    BookOpen,
    CalendarCog,
    CalendarPlus,
    Globe,
    ListChecks,
    LucideIcon,
    Search,
    TagIcon,
} from "lucide-react-native"
import { TintKey } from "@/theme/palettes"

type DrawerSection = "Lists" | "Recipes" | "Admin"

type DrawerEntry = {
    /** The route: the name of its file or folder in src/app. */
    name: string
    label: string
    Icon: LucideIcon
    tint: TintKey
    section: DrawerSection
}

export const DRAWER_SECTIONS: DrawerSection[] = ["Lists", "Recipes", "Admin"]

// Each entry owns a garden tint for its badge. Settings lives on the round
// button at the bottom of the drawer instead of in the list. Only admins see
// the "Admin" section.
export const DRAWER_ENTRIES: DrawerEntry[] = [
    { name: "index", label: "Shopping list", Icon: ListChecks, tint: "mint", section: "Lists" },
    { name: "weekly", label: "Weekly list", Icon: CalendarPlus, tint: "butter", section: "Lists" },
    { name: "searchProducts", label: "Search products", Icon: Search, tint: "lilac", section: "Lists" },
    { name: "recipes", label: "My recipes", Icon: Bookmark, tint: "peach", section: "Recipes" },
    { name: "online-recipes", label: "Online recipes", Icon: Globe, tint: "sky", section: "Recipes" },
    { name: "logs", label: "Logs", Icon: BookOpen, tint: "lilac", section: "Admin" },
    { name: "categories", label: "Categories", Icon: TagIcon, tint: "mint", section: "Admin" },
    { name: "weeklyCategories", label: "Weekly categories", Icon: CalendarCog, tint: "butter", section: "Admin" },
]

export const DRAWER_ROUTES = [...DRAWER_ENTRIES.map(({ name }) => name), "settings"]
