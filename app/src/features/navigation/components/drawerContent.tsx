import { ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import Animated from "react-native-reanimated"
import { PressableScale } from "pressto"
import * as Haptics from "expo-haptics"
import { ChevronsUpDown, Moon, Settings, Sun } from "lucide-react-native"
import MiniMascot from "@/components/miniMascot"
import { RoundButton, TintBadge } from "@/components/ui"
import useThemes from "@/theme/useThemes"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_M, DISPLAY_FONT, SPACING } from "@/theme/tokens"
import { isAdminUser, VERSION } from "@/lib/constants"
import { DRAWER_ENTRIES, DRAWER_SECTIONS } from "@/features/navigation/drawerEntries"
import { useDrawerIndicator } from "@/features/navigation/useDrawerIndicator"
import { useDrawerStatus } from "expo-router/drawer"
import type { DrawerContentComponentProps } from "expo-router/drawer"

type Props = Pick<DrawerContentComponentProps, "state" | "navigation"> & {
    openThemes: () => void
    openUsers: () => void
    /** Left out while the assistant is turned off. */
    openAssistant?: () => void
}

export default function DrawerContent({ openThemes, openUsers, openAssistant, state, navigation }: Props) {
    const { vars, isLight } = useThemes()
    const user = useSettingsStore((s) => s.user)
    const sections = DRAWER_SECTIONS.filter((section) => section !== "Admin" || isAdminUser(user))
    const activeName = state.routes[state.index]?.name

    const { indicatorStyle, onSectionLayout, onItemLayout } = useDrawerIndicator(activeName)

    const go = (name: string) => {
        void Haptics.selectionAsync()
        navigation.navigate(name)
        navigation.closeDrawer()
    }

    const askAssistant = () => {
        navigation.closeDrawer()
        openAssistant?.()
    }

    return (
        <SafeAreaView edges={["top", "bottom"]} style={[styles.container, { backgroundColor: vars.backgroundColor }]}>
            {/* The current user is the title; tap it to switch. */}
            <View style={styles.top}>
                <PressableScale
                    onPress={openUsers}
                    accessibilityRole="button"
                    accessibilityLabel={`Current user ${user ?? "none"}. Switch user`}
                    style={styles.userButton}
                >
                    <Text numberOfLines={1} style={[styles.userName, { color: vars.textColor }]}>
                        {user || "Who's shopping?"}
                    </Text>
                    <ChevronsUpDown size={18} color={vars.secondaryTextColor} strokeWidth={2.4} />
                </PressableScale>

                <RoundButton Icon={isLight ? Sun : Moon} label="Appearance" onPress={openThemes} tone="surface" />
            </View>

            <ScrollView style={styles.scroll} contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
                <Animated.View
                    pointerEvents="none"
                    style={[styles.indicator, { backgroundColor: vars.surfaceColor }, vars.cardShadow, indicatorStyle]}
                />

                {sections.map((section) => (
                    <View key={section} onLayout={onSectionLayout(section)} style={styles.section}>
                        <Text style={[styles.sectionLabel, { color: vars.secondaryTextColor }]}>{section}</Text>

                        {DRAWER_ENTRIES.filter((item) => item.section === section).map((item) => {
                            const active = item.name === activeName

                            return (
                                <View key={item.name} onLayout={onItemLayout(section, item.name)}>
                                    <PressableScale
                                        onPress={() => go(item.name)}
                                        accessibilityRole="button"
                                        accessibilityState={{ selected: active }}
                                        style={styles.item}
                                    >
                                        <TintBadge Icon={item.Icon} tint={item.tint} size={34} />
                                        <Text
                                            numberOfLines={1}
                                            style={[
                                                styles.itemLabel,
                                                { color: vars.textColor, fontWeight: active ? "700" : "500" },
                                            ]}
                                        >
                                            {item.label}
                                        </Text>
                                    </PressableScale>
                                </View>
                            )
                        })}
                    </View>
                ))}
            </ScrollView>

            <View style={styles.bottom}>
                {openAssistant ? (
                    <PressableScale
                        onPress={askAssistant}
                        accessibilityRole="button"
                        accessibilityLabel="Ask the assistant"
                        style={[styles.assistant, { backgroundColor: vars.surfaceColor }, vars.floatShadow]}
                    >
                        <MenuMascot />
                        <Text style={[styles.assistantLabel, { color: vars.textColor }]}>Ask assistant</Text>
                    </PressableScale>
                ) : (
                    <View />
                )}

                <RoundButton Icon={Settings} label="Settings" onPress={() => go("settings")} tone="surface" />
            </View>

            <Text style={[styles.version, { color: vars.secondaryTextColor }]}>
                {__DEV__ ? "Dev · " : ""}Version {VERSION}
            </Text>
        </SafeAreaView>
    )
}

/** On its own, so opening the menu only draws this again. It says hello every time. */
function MenuMascot() {
    return <MiniMascot mood="happy" size={30} active={useDrawerStatus() === "open"} />
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: SPACING.l,
    },
    top: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: SPACING.m,
        paddingTop: SPACING.s,
        paddingBottom: SPACING.l,
    },
    userButton: {
        flexShrink: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        minHeight: 44,
    },
    userName: {
        flexShrink: 1,
        fontFamily: DISPLAY_FONT,
        fontSize: 32,
        fontWeight: "800",
        letterSpacing: -0.6,
    },
    scroll: {
        flex: 1,
    },
    list: {
        paddingBottom: SPACING.l,
        gap: SPACING.l,
    },
    section: {
        gap: 2,
    },
    sectionLabel: {
        fontSize: 15,
        fontWeight: "600",
        marginLeft: 6,
        marginBottom: 4,
    },
    indicator: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
    },
    item: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        minHeight: 50,
        paddingHorizontal: 8,
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
    },
    itemLabel: {
        flexShrink: 1,
        fontSize: 17,
    },
    bottom: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingTop: SPACING.s,
    },
    assistant: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        height: 48,
        paddingLeft: 10,
        paddingRight: 18,
        borderRadius: BORDER_RADIUS_FULL,
    },
    assistantLabel: {
        fontFamily: DISPLAY_FONT,
        fontWeight: "700",
        fontSize: 16,
    },
    version: {
        fontSize: 12,
        textAlign: "center",
        marginTop: SPACING.m,
    },
})
