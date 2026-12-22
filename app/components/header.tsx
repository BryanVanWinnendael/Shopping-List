import { ActivityIndicator, StyleSheet, Text } from "react-native"
import LiquidGlassView from "@/components/native/liquidGlassView"
import { usePathname } from "expo-router"
import { useProductsListStore } from "@/stores/useProductsListStore"
import { useHeaderStore } from "@/stores/useHeaderStore"
import ListHeader from "@/components/listHeader"
import useThemes from "@/hooks/themes/useThemes"
import { BORDER_RADIUS_FULL, DISPLAY_FONT } from "@/lib/theme"

const ROUTE_TITLES: Record<string, string> = {
    index: "Shopping list",
    weeklyCategories: "Weekly categories",
    weekly: "Weekly list",
    "online-recipes": "Online recipes",
    searchProducts: "Search products",
}

const HEADER_MAX_WIDTH = 240

/** The floating title pill on the right of every drawer screen. */
export default function Header() {
    const { vars } = useThemes()
    const pathname = usePathname()
    const currentRouteName = pathname === "/" ? "index" : (pathname.split("/").filter(Boolean).pop() ?? "index")

    // Select only what's shown, so the header doesn't re-render on every product edit.
    const loading = useProductsListStore((state) => state.products === null)
    const text = useHeaderStore((state) => state.headers[currentRouteName as keyof typeof state.headers])

    const headerTitle =
        ROUTE_TITLES[currentRouteName] ?? currentRouteName.charAt(0).toUpperCase() + currentRouteName.slice(1)

    return (
        <LiquidGlassView style={styles.pill}>
            {currentRouteName === "index" ? (
                loading ? (
                    <ActivityIndicator size="small" color={vars.secondaryTextColor} />
                ) : (
                    <ListHeader />
                )
            ) : (
                <Text numberOfLines={1} style={[styles.title, { color: vars.textColor }]}>
                    {text || headerTitle}
                </Text>
            )}
        </LiquidGlassView>
    )
}

const styles = StyleSheet.create({
    pill: {
        minHeight: 44,
        maxWidth: HEADER_MAX_WIDTH,
        borderRadius: BORDER_RADIUS_FULL,
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 18,
    },
    title: {
        fontFamily: DISPLAY_FONT,
        fontWeight: "700",
        fontSize: 16,
    },
})
