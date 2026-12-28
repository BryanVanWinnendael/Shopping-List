import { useCallback, useEffect } from "react"
import { StatusBar, StyleSheet } from "react-native"
import { usePathname } from "expo-router"
import * as Haptics from "expo-haptics"
import { PressablesConfig } from "pressto"
import { QueryClientProvider } from "@tanstack/react-query"
import { GestureHandlerRootView } from "react-native-gesture-handler"
import Toast from "react-native-toast-message"
import ErrorScreen from "@/components/errorScreen"
import SheetBackdrop from "@/components/bottom-sheet/sheetBackdrop"
import { useBottomSheet } from "@/components/bottom-sheet/useBottomSheet"
import PhotoFlight from "@/components/photo-flight/photoFlight"
import { TOAST_CONFIG } from "@/components/toasts/toastConfig"
import AssistantSheet from "@/features/assistant/components/assistantSheet"
import { registerAssistantSheet } from "@/features/assistant/lib/assistantUi"
import { useAiContextStore } from "@/features/assistant/useAiContextStore"
import AppDrawer from "@/features/navigation/components/appDrawer"
import { useNotificationsStore } from "@/features/notifications/useNotificationsStore"
import { useRecipesStore } from "@/features/recipes/useRecipesStore"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import { listenToProducts } from "@/features/shopping-list/productActions"
import ThemesSheet from "@/features/themes/components/themesSheet"
import ThemeTransition from "@/features/themes/components/themeTransition"
import SelectUser from "@/features/users/components/selectUser"
import UsersSheet from "@/features/users/components/usersSheet"
import { useConnectionToast } from "@/hooks/useConnectionToast"
import { useShake } from "@/hooks/useShake"
import { reportCrashes } from "@/lib/crashReports"
import { queryClient } from "@/lib/query"
import useThemes from "@/theme/useThemes"

// A mistake on one screen shows an error there, and the menu keeps working. Outside the screens it takes the place of
// the whole app.
export const unstable_settings = { screenErrorBoundary: ErrorScreen }
export { ErrorScreen as ErrorBoundary }

if (!__DEV__) reportCrashes()

const softHaptic = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft)
}

// Press feedback: quick, critically damped (no wobble), and still interruptible.
// The old damping/stiffness spring took 400ms+ to settle on every button and row.
const PRESSABLES_ANIMATION_CONFIG = { duration: 200, dampingRatio: 1 }
const PRESSABLES_CONFIG = { minScale: 0.95, activeOpacity: 0.6 }
const PRESSABLES_HANDLERS = { onPress: softHaptic }

/** Loads what every screen needs: once on startup, and what belongs to the user again when that changes. */
function useLoadAppData() {
    const user = useSettingsStore((state) => state.user)

    useEffect(() => {
        void useSettingsStore.getState().loadSettings()
        void useAiContextStore.getState().loadProvider()
        listenToProducts()
    }, [])

    useEffect(() => {
        void useRecipesStore.getState().loadRecipes()
        void useNotificationsStore.getState().loadNotifications()
    }, [user])
}

export default function RootLayout() {
    const { vars, isLight } = useThemes()
    const pathname = usePathname()

    const themesSheet = useBottomSheet()
    const usersSheet = useBottomSheet()
    const assistantSheet = useBottomSheet()
    const assistantEnabled = useAiContextStore((state) => state.provider !== "disabled")

    const openAssistant = useCallback(() => {
        if (!assistantEnabled) return

        softHaptic()
        assistantSheet.open()
    }, [assistantEnabled, assistantSheet])

    // Lets assistant actions close the chat, e.g. after opening a screen.
    useEffect(() => {
        registerAssistantSheet(assistantSheet.close)
        return () => registerAssistantSheet(null)
    }, [assistantSheet])

    useLoadAppData()
    useShake(openAssistant)
    useConnectionToast()

    return (
        <QueryClientProvider client={queryClient}>
            <PressablesConfig
                animationType="spring"
                animationConfig={PRESSABLES_ANIMATION_CONFIG}
                config={PRESSABLES_CONFIG}
                globalHandlers={PRESSABLES_HANDLERS}
            >
                <GestureHandlerRootView style={[styles.fill, { backgroundColor: vars.backgroundColor }]}>
                    {/* Everything inside is captured for the circular theme reveal. */}
                    <ThemeTransition>
                        <SelectUser />
                        <StatusBar barStyle={isLight ? "dark-content" : "light-content"} animated />

                        {/* No keyboard handling here: docks move themselves (KeyboardDock). */}
                        <SheetBackdrop>
                            <AppDrawer
                                openThemes={themesSheet.open}
                                openUsers={usersSheet.open}
                                openAssistant={assistantEnabled ? openAssistant : undefined}
                            />
                            <PhotoFlight />
                        </SheetBackdrop>

                        <ThemesSheet sheetRef={themesSheet.sheetRef} />
                        <UsersSheet sheetRef={usersSheet.sheetRef} />
                        <AssistantSheet pathname={pathname} sheetRef={assistantSheet.sheetRef} />

                        <Toast config={TOAST_CONFIG} topOffset={100} />
                    </ThemeTransition>
                </GestureHandlerRootView>
            </PressablesConfig>
        </QueryClientProvider>
    )
}

const styles = StyleSheet.create({
    fill: {
        flex: 1,
        height: "100%",
    },
})
