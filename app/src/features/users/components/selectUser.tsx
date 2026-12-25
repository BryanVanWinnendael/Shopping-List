import { PressableScale } from "pressto"
import { Modal, ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { ChevronRight } from "lucide-react-native"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import { USERS_ARRAY } from "@/lib/constants"
import Mascot from "@/components/mascot"
import Avatar from "@/features/users/components/avatar"
import useThemes from "@/theme/useThemes"
import { BORDER_RADIUS_L, DISPLAY_FONT, SPACING } from "@/theme/tokens"

// First run: a warm hello from the mascot, then one big card per person.
export default function SelectUser() {
    const { user, setUser } = useSettingsStore()
    const { vars } = useThemes()

    return (
        <Modal visible={user === "None"} transparent animationType="fade">
            <View style={[styles.overlay, { backgroundColor: vars.backgroundColor }]}>
                <SafeAreaView edges={["top", "bottom"]} style={styles.safe}>
                    <ScrollView
                        contentContainerStyle={styles.content}
                        showsVerticalScrollIndicator={false}
                        bounces={false}
                    >
                        <Mascot mood="wave" size={136} style={styles.mascot} />

                        <Text accessibilityRole="header" style={[styles.title, { color: vars.textColor }]}>
                            Who's shopping?
                        </Text>
                        <Text style={[styles.body, { color: vars.secondaryTextColor }]}>
                            Pick your name so everyone can see who added what.
                        </Text>

                        <View style={styles.options}>
                            {USERS_ARRAY.map((u) => (
                                <PressableScale
                                    key={u}
                                    onPress={() => setUser(u)}
                                    accessibilityRole="button"
                                    accessibilityLabel={`I'm ${u}`}
                                    style={[styles.option, { backgroundColor: vars.surfaceColor }, vars.cardShadow]}
                                >
                                    <Avatar user={u} size={44} />
                                    <Text numberOfLines={1} style={[styles.optionText, { color: vars.textColor }]}>
                                        {u}
                                    </Text>
                                    <ChevronRight size={20} color={vars.secondaryTextColor} strokeWidth={2.4} />
                                </PressableScale>
                            ))}
                        </View>
                    </ScrollView>
                </SafeAreaView>
            </View>
        </Modal>
    )
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
    },
    safe: {
        flex: 1,
    },
    content: {
        flexGrow: 1,
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: SPACING.xl,
        paddingVertical: SPACING.xxl,
    },
    mascot: {
        marginBottom: SPACING.l,
    },
    title: {
        fontFamily: DISPLAY_FONT,
        fontSize: 32,
        fontWeight: "800",
        letterSpacing: -0.6,
        textAlign: "center",
    },
    body: {
        fontSize: 16,
        lineHeight: 22,
        textAlign: "center",
        marginTop: SPACING.s,
        maxWidth: 300,
    },
    options: {
        alignSelf: "stretch",
        maxWidth: 420,
        width: "100%",
        marginTop: SPACING.xl,
        gap: SPACING.m,
    },
    option: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        minHeight: 72,
        paddingHorizontal: SPACING.l,
        borderRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
    },
    optionText: {
        flex: 1,
        fontFamily: DISPLAY_FONT,
        fontSize: 20,
        fontWeight: "700",
    },
})
