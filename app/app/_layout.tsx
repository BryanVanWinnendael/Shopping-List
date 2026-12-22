import { useCallback, useEffect, useRef } from "react"
import { Appearance, KeyboardAvoidingView, Platform, StatusBar, StyleSheet } from "react-native"
import { GestureHandlerRootView } from "react-native-gesture-handler"
import Drawer from "expo-router/drawer"
import { usePathname } from "expo-router"
import { PressablesConfig } from "pressto"
import * as Haptics from "expo-haptics"
import Toast, { ToastConfig } from "react-native-toast-message"
import { Bookmark, BookOpen, CalendarCog, CalendarPlus, Globe, ListChecks, Search, TagIcon } from "lucide-react-native"
import CustomDrawerContent, { DrawerEntry } from "@/components/customDrawerContent"
import DrawerScene from "@/components/drawer/drawerScene"
import ThemeTransition from "@/components/themes/themeTransition"
import ThemesBottomSheet from "@/components/themes/bottomSheet"
import UsersBottomSheet from "@/components/users/bottomSheet"
import SelectUser from "@/components/users/selectUser"
import AiChatBottomSheet from "@/components/ai/chatBottomSheet"
import { registerAssistantSheet } from "@/lib/ai/assistantUi"
import SuccessToast from "@/components/toasts/success"
import ErrorToast from "@/components/toasts/error"
import { BottomSheetRef } from "@/components/native/bottom-sheet/appBottomSheet"
import useThemes from "@/hooks/themes/useThemes"
import useUsers from "@/hooks/users/useUsers"
import { useShake } from "@/hooks/useShake"
import { useNetworkMonitor } from "@/hooks/useNetworkMonitor"
import { useSettingsStore } from "@/stores/useSettingsStore"
import { useRecipesStore } from "@/stores/useRecipesStore"
import { useNotificationsStore } from "@/stores/useNotificationsStore"
import { useAiContextStore } from "@/stores/useAiContextStore"
import { ADMIN_USERS_ARRAY } from "@/lib/constants"

const softHaptic = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft)
}

// Each entry owns a garden tint for its badge. Settings lives on the round
// button at the bottom of the drawer instead of in the list.
const DRAWER_ENTRIES: DrawerEntry[] = [
    { name: "index", label: "Shopping list", Icon: ListChecks, tint: "mint", section: "Lists" },
    { name: "weekly", label: "Weekly list", Icon: CalendarPlus, tint: "butter", section: "Lists" },
    { name: "searchProducts", label: "Search products", Icon: Search, tint: "lilac", section: "Lists" },
    { name: "recipes", label: "My recipes", Icon: Bookmark, tint: "peach", section: "Recipes" },
    { name: "online-recipes", label: "Online recipes", Icon: Globe, tint: "sky", section: "Recipes" },
    { name: "logs", label: "Logs", Icon: BookOpen, tint: "lilac", section: "Admin", adminOnly: true },
    { name: "categories", label: "Categories", Icon: TagIcon, tint: "mint", section: "Admin", adminOnly: true },
    {
        name: "weeklyCategories",
        label: "Weekly categories",
        Icon: CalendarCog,
        tint: "butter",
        section: "Admin",
        adminOnly: true,
    },
]

const DRAWER_SCREEN_NAMES = [...DRAWER_ENTRIES.map((entry) => entry.name), "settings"]

// Press feedback: quick, critically damped (no wobble), and still interruptible.
// The old damping/stiffness spring took 400ms+ to settle on every button and row.
const PRESSABLES_ANIMATION_CONFIG = { duration: 200, dampingRatio: 1 }
const PRESSABLES_CONFIG = { minScale: 0.95, activeOpacity: 0.6 }
const PRESSABLES_HANDLERS = { onPress: softHaptic }

const TOAST_CONFIG: ToastConfig = {
    success: ({ text1, text2 }) => <SuccessToast text1={text1} text2={text2} />,
    error: ({ text1, text2 }) => <ErrorToast text1={text1} text2={text2} />,
}

export default function RootLayout() {
    const { vars, appearance, actions: themesActions, refs: themesRefs } = useThemes()
    const { actions: usersActions, refs: usersRefs } = useUsers()

    const provider = useAiContextStore((state) => state.provider)
    const loadProvider = useAiContextStore((state) => state.loadProvider)
    const user = useSettingsStore((state) => state.user)
    const theme = useSettingsStore((state) => state.theme)
    const loadSettings = useSettingsStore((state) => state.loadSettings)
    const loadRecipes = useRecipesStore((state) => state.loadRecipes)
    const loadNotifications = useNotificationsStore((state) => state.loadNotifications)

    const pathname = usePathname()
    const assistantSheetRef = useRef<BottomSheetRef>(null)

    const isAdmin = ADMIN_USERS_ARRAY.includes(user ?? "")

    const openAssistant = useCallback(() => {
        if (provider === "disabled") return

        softHaptic()
        assistantSheetRef.current?.expand()
    }, [provider])

    const closeAssistant = useCallback(() => {
        assistantSheetRef.current?.close()
    }, [])

    useEffect(() => {
        loadProvider()
    }, [loadProvider])

    // Lets assistant actions close the chat, e.g. after opening a screen.
    useEffect(() => {
        registerAssistantSheet(closeAssistant)
        return () => registerAssistantSheet(null)
    }, [closeAssistant])

    // Settings once on startup (loadSettings also sets `user`, so it must not
    // depend on it); user-scoped data whenever the user changes.
    useEffect(() => {
        loadSettings()
    }, [loadSettings])

    useEffect(() => {
        loadRecipes()
        loadNotifications()
    }, [user, loadRecipes, loadNotifications])

    useShake(openAssistant)
    useNetworkMonitor()

    return (
        <PressablesConfig
            animationType="spring"
            animationConfig={PRESSABLES_ANIMATION_CONFIG}
            config={PRESSABLES_CONFIG}
            globalHandlers={PRESSABLES_HANDLERS}
        >
            <GestureHandlerRootView style={[styles.root, { backgroundColor: vars.backgroundColor }]}>
                {/* Everything inside is captured for the circular theme reveal. */}
                <ThemeTransition>
                    <SelectUser />
                    <StatusBar barStyle={theme === "light" ? "dark-content" : "light-content"} animated />

                    <KeyboardAvoidingView
                        style={styles.fill}
                        behavior={Platform.OS === "ios" ? "padding" : undefined}
                        keyboardVerticalOffset={0}
                    >
                        <Drawer
                            detachInactiveScreens
                            // Every screen draws its own floating header inside DrawerScene, so the
                            // header rounds and dims together with the screen when the drawer opens.
                            screenLayout={({ children, navigation }) => (
                                <DrawerScene openDrawer={navigation.openDrawer}>{children}</DrawerScene>
                            )}
                            screenOptions={{
                                headerShown: false,
                                // The navigator paints each scene with its theme background (white).
                                // DrawerScene draws its own, so this must stay clear or the white
                                // shows behind the rounded corners while the drawer is open.
                                sceneStyle: styles.clearScene,
                                swipeEdgeWidth: 200,
                                lazy: true,
                                // "back": the drawer stays put underneath and the screen slides over it.
                                drawerType: "back",
                                overlayColor: "transparent",
                                drawerStyle: { width: "80%", backgroundColor: vars.backgroundColor },
                            }}
                            drawerContent={(props) => (
                                <CustomDrawerContent
                                    {...props}
                                    entries={DRAWER_ENTRIES}
                                    isAdmin={isAdmin}
                                    openThemes={themesActions.open}
                                    openUsers={usersActions.open}
                                    openAssistant={provider === "disabled" ? undefined : openAssistant}
                                />
                            )}
                        >
                            {DRAWER_SCREEN_NAMES.map((name) => (
                                <Drawer.Screen key={name} name={name} />
                            ))}
                        </Drawer>
                    </KeyboardAvoidingView>

                    <ThemesBottomSheet sheetRef={themesRefs.bottomSheetRef} close={themesActions.close} />
                    <UsersBottomSheet sheetRef={usersRefs.bottomSheetRef} close={usersActions.close} />
                    <AiChatBottomSheet pathname={pathname} sheetRef={assistantSheetRef} onClose={closeAssistant} />

                    <Toast config={TOAST_CONFIG} topOffset={100} />
                </ThemeTransition>
            </GestureHandlerRootView>
        </PressablesConfig>
    )
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        height: "100%",
    },
    fill: {
        flex: 1,
        height: "100%",
    },
    clearScene: {
        backgroundColor: "transparent",
    },
})
