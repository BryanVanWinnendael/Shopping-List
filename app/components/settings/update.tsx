import { ScrollView, StyleSheet, Text, View } from "react-native"
import { useModalAnimation } from "@/hooks/useModalAnimation"
import updates from "@/assets/updates.json"
import useThemes from "@/hooks/themes/useThemes"
import { Sparkles } from "lucide-react-native"
import { PillButton } from "@/components/ui"
import { RowPill, SettingsRow } from "@/components/settings/row"
import SettingsModal from "@/components/settings/settingsModal"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_L, DISPLAY_FONT, SPACING } from "@/lib/theme"

export default function Update() {
    const { vars } = useThemes()

    const { visible: modalVisible, open: openModal, close: closeModal, animatedStyle } = useModalAnimation()

    return (
        <>
            <SettingsRow
                Icon={Sparkles}
                tint="sky"
                title="Release notes"
                subtitle="What's new in the app"
                right={<RowPill label="Read" onPress={openModal} accessibilityLabel="Read release notes" />}
            />

            <SettingsModal
                visible={modalVisible}
                onClose={closeModal}
                animatedStyle={animatedStyle}
                title="Release notes"
                subtitle="Latest app improvements and updates"
                actions={<PillButton label="Done" onPress={closeModal} style={styles.flex1} />}
            >
                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                >
                    {updates.map((update, index) => (
                        <View
                            key={index}
                            style={[styles.entry, { backgroundColor: vars.surfaceColor }, vars.cardShadow]}
                        >
                            <View style={styles.metaRow}>
                                <View style={[styles.badge, { backgroundColor: vars.tints.sky }]}>
                                    <Text style={[styles.badgeText, { color: vars.dots.sky }]}>{update.date}</Text>
                                </View>

                                {!!update.version && (
                                    <View style={[styles.badge, { backgroundColor: vars.secondaryBackgroundColor }]}>
                                        <Text style={[styles.badgeText, { color: vars.secondaryTextColor }]}>
                                            v{update.version}
                                        </Text>
                                    </View>
                                )}
                            </View>

                            <View style={styles.pointsList}>
                                {update.text.map((point, idx) => (
                                    <View key={idx} style={styles.pointRow}>
                                        <View style={[styles.dot, { backgroundColor: vars.dots.mint }]} />

                                        <Text style={[styles.pointText, { color: vars.textColor }]}>{point}</Text>
                                    </View>
                                ))}
                            </View>
                        </View>
                    ))}
                </ScrollView>
            </SettingsModal>
        </>
    )
}

const styles = StyleSheet.create({
    flex1: {
        flex: 1,
    },
    scrollView: {
        marginTop: SPACING.l,
        flexGrow: 0,
        flexShrink: 1,
    },
    scrollContent: {
        paddingVertical: SPACING.xs,
        gap: SPACING.m,
    },
    entry: {
        borderRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
        padding: SPACING.l,
    },
    metaRow: {
        flexDirection: "row",
        alignItems: "center",
        flexWrap: "wrap",
        gap: SPACING.s,
        marginBottom: SPACING.m,
    },
    badge: {
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: BORDER_RADIUS_FULL,
    },
    badgeText: {
        fontFamily: DISPLAY_FONT,
        fontWeight: "700",
        fontSize: 13,
    },
    pointsList: {
        gap: 10,
    },
    pointRow: {
        flexDirection: "row",
        alignItems: "flex-start",
    },
    dot: {
        width: 7,
        height: 7,
        borderRadius: BORDER_RADIUS_FULL,
        marginTop: 8,
        marginRight: SPACING.m,
    },
    pointText: {
        flex: 1,
        fontSize: 15,
        lineHeight: 22,
    },
})
