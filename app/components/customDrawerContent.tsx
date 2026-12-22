import { ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { PressableScale } from "pressto"
import * as Haptics from "expo-haptics"
import { ChevronsUpDown, LucideIcon, Moon, Settings, Sun } from "lucide-react-native"
import { MascotArt } from "@/components/mascot"
import { RoundButton, TintBadge } from "@/components/ui"
import useThemes, { TintKey } from "@/hooks/themes/useThemes"
import { useSettingsStore } from "@/stores/useSettingsStore"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_M, DISPLAY_FONT, SPACING } from "@/lib/theme"
import { VERSION } from "@/lib/constants"

export type DrawerEntry = {
    name: string
    label: string
    Icon: LucideIcon
    tint: TintKey
    section: "Lists" | "Recipes" | "Admin"
    adminOnly?: boolean
}

type Props = {
    entries: DrawerEntry[]
    isAdmin: boolean
    openThemes: () => void
    openUsers: () => void
    openAssistant?: () => void
    state: any
    navigation: any
}

const SECTIONS: DrawerEntry["section"][] = ["Lists", "Recipes", "Admin"]

export default function CustomDrawerContent({
    entries,
    isAdmin,
    openThemes,
    openUsers,
    openAssistant,
    state,
    navigation,
}: Props) {
    const { vars, isLight } = useThemes()
    const user = useSettingsStore((s) => s.user)
    const activeName: string = state.routes[state.index]?.name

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
                {SECTIONS.map((section) => {
                    const items = entries.filter((e) => e.section === section && (!e.adminOnly || isAdmin))
                    if (items.length === 0) return null

                    return (
                        <View key={section} style={styles.section}>
                            <Text style={[styles.sectionLabel, { color: vars.secondaryTextColor }]}>{section}</Text>

                            {items.map((item) => {
                                const active = item.name === activeName

                                return (
                                    <PressableScale
                                        key={item.name}
                                        onPress={() => go(item.name)}
                                        accessibilityRole="button"
                                        accessibilityState={{ selected: active }}
                                        style={[
                                            styles.item,
                                            active && { backgroundColor: vars.surfaceColor },
                                            active && vars.cardShadow,
                                        ]}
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
                                )
                            })}
                        </View>
                    )
                })}
            </ScrollView>

            <View style={styles.bottom}>
                {openAssistant ? (
                    <PressableScale
                        onPress={askAssistant}
                        accessibilityRole="button"
                        accessibilityLabel="Ask the assistant"
                        style={[styles.assistant, { backgroundColor: vars.surfaceColor }, vars.floatShadow]}
                    >
                        <MascotArt mood="happy" size={30} />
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
