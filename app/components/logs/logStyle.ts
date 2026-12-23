import { Platform } from "react-native"
import {
    Bell,
    CalendarClock,
    ChefHat,
    Image,
    LucideIcon,
    Search,
    Server,
    Shapes,
    Smartphone,
    Waypoints,
} from "lucide-react-native"
import { TintKey } from "@/hooks/themes/useThemes"

export const MONO_FONT = Platform.select({ ios: "Menlo", default: "monospace" })

const SERVICES: Record<string, { Icon: LucideIcon; tint: TintKey }> = {
    App: { Icon: Smartphone, tint: "mint" },
    "API Gateway": { Icon: Waypoints, tint: "sky" },
    Recipes: { Icon: ChefHat, tint: "peach" },
    Notifications: { Icon: Bell, tint: "butter" },
    Products: { Icon: Search, tint: "lilac" },
    // Services that are part of Products now; older logs still have them
    Cron: { Icon: CalendarClock, tint: "butter" },
    "Products Search": { Icon: Search, tint: "lilac" },
    "Category Model": { Icon: Shapes, tint: "lilac" },
    Storage: { Icon: Image, tint: "sky" },
}

/** The icon and color of a service, the same everywhere on the logs page. */
export const getServiceStyle = (service: string) => SERVICES[service] ?? { Icon: Server, tint: "sky" as const }
