import { memo } from "react"
import { StyleSheet } from "react-native"
import Drawer from "expo-router/drawer"
import DrawerContent from "@/features/navigation/components/drawerContent"
import DrawerScene from "@/features/navigation/components/drawerScene"
import { DRAWER_ROUTES } from "@/features/navigation/drawerEntries"
import { ScreenTheme } from "@/theme/screenTheme"

type Props = {
    openThemes: () => void
    openUsers: () => void
    /** Left out while the assistant is turned off. */
    openAssistant?: () => void
}

/** The drawer with all its screens. Memoized and without theme colors, so a theme switch doesn't draw every screen. */
export default memo(function AppDrawer({ openThemes, openUsers, openAssistant }: Props) {
    return (
        <Drawer
            detachInactiveScreens
            // Every screen draws its own floating header inside DrawerScene, so the
            // header rounds and dims together with the screen when the drawer opens.
            screenLayout={({ children, navigation }) => (
                <ScreenTheme>
                    <DrawerScene openDrawer={navigation.openDrawer}>{children}</DrawerScene>
                </ScreenTheme>
            )}
            screenOptions={{
                headerShown: false,
                // The navigator paints each scene with its theme background (white).
                // DrawerScene draws its own, so this must stay clear or the white
                // shows behind the rounded corners while the drawer is open.
                sceneStyle: styles.clear,
                swipeEdgeWidth: 200,
                lazy: true,
                // "back": the drawer stays put underneath and the screen slides over it.
                drawerType: "back",
                overlayColor: "transparent",
                // DrawerContent draws the background.
                drawerStyle: styles.drawer,
            }}
            drawerContent={(props) => (
                <DrawerContent {...props} openThemes={openThemes} openUsers={openUsers} openAssistant={openAssistant} />
            )}
        >
            {DRAWER_ROUTES.map((name) => (
                <Drawer.Screen key={name} name={name} />
            ))}
        </Drawer>
    )
})

const styles = StyleSheet.create({
    clear: {
        backgroundColor: "transparent",
    },
    drawer: {
        width: "80%",
        backgroundColor: "transparent",
    },
})
