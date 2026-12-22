import { useState } from "react"
import { StyleSheet, Text, View } from "react-native"
import Slider from "@react-native-community/slider"
import { useModalAnimation } from "@/hooks/useModalAnimation"
import * as Haptics from "expo-haptics"
import CategoryIcon from "@/components/categoryIcon"
import { useSettingsStore } from "@/stores/useSettingsStore"
import useThemes from "@/hooks/themes/useThemes"
import { DEFAULT_FONT_SIZE, MAX_FONT_SIZE, MIN_FONT_SIZE } from "@/lib/constants"
import { Type } from "lucide-react-native"
import { PillButton } from "@/components/ui"
import { RowPill, SettingsRow } from "@/components/settings/row"
import SettingsModal from "@/components/settings/settingsModal"
import { BORDER_RADIUS_L, DISPLAY_FONT, SPACING } from "@/lib/theme"

export default function FontSize() {
    const { vars } = useThemes()
    const fontSize = useSettingsStore((state) => state.fontSize)
    const setFontSize = useSettingsStore((state) => state.setFontSize)

    const { visible: modalVisible, open: openModal, close: closeModal, animatedStyle } = useModalAnimation()
    const [tempFontSize, setTempFontSize] = useState(fontSize)

    const getTextSize = tempFontSize / 2
    const getLabelSize = tempFontSize / 3

    const resetFontSize = () => {
        setTempFontSize(DEFAULT_FONT_SIZE)
        setFontSize(DEFAULT_FONT_SIZE)
    }

    const applyFontSize = () => {
        setFontSize(tempFontSize)
        closeModal()
    }

    return (
        <>
            <SettingsRow
                Icon={Type}
                tint="butter"
                title="Text size"
                subtitle="How big products read in the lists"
                right={
                    <RowPill
                        label="Edit"
                        accessibilityLabel="Edit text size"
                        onPress={() => {
                            // Start from the saved size (it may have loaded after mount, or a previous edit was cancelled).
                            setTempFontSize(fontSize)
                            openModal()
                        }}
                    />
                }
            />

            <SettingsModal
                visible={modalVisible}
                onClose={closeModal}
                animatedStyle={animatedStyle}
                title="Text size"
                subtitle="How big products read in the lists"
                actions={
                    <>
                        <PillButton label="Reset" variant="ghost" onPress={resetFontSize} style={styles.flex1} />
                        <PillButton label="Done" onPress={applyFontSize} style={styles.flex1} />
                    </>
                }
            >
                <View style={[styles.preview, { backgroundColor: vars.surfaceColor }, vars.cardShadow]}>
                    <CategoryIcon category="remaining" />

                    <View style={styles.previewText}>
                        <Text
                            style={[styles.previewName, { fontSize: getTextSize, color: vars.textColor }]}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                        >
                            Font size preview
                        </Text>

                        <Text
                            style={[styles.previewAddedBy, { fontSize: getLabelSize, color: vars.secondaryTextColor }]}
                        >
                            added by
                        </Text>
                    </View>
                </View>

                <View style={styles.sliderRow}>
                    <Text style={[styles.small, { color: vars.secondaryTextColor }]}>A</Text>
                    <Slider
                        style={styles.slider}
                        minimumValue={MIN_FONT_SIZE}
                        maximumValue={MAX_FONT_SIZE}
                        maximumTrackTintColor={vars.secondaryBorderColor}
                        step={1}
                        value={tempFontSize}
                        onValueChange={(val) => setTempFontSize(Math.round(val))}
                        minimumTrackTintColor={vars.accentColor}
                        onSlidingStart={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
                    />
                    <Text style={[styles.large, { color: vars.secondaryTextColor }]}>A</Text>
                </View>
            </SettingsModal>
        </>
    )
}

const styles = StyleSheet.create({
    flex1: {
        flex: 1,
    },
    preview: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        minHeight: 72,
        marginTop: SPACING.xl,
        paddingVertical: SPACING.m,
        paddingLeft: SPACING.m,
        paddingRight: SPACING.l,
        borderRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
    },
    previewText: {
        flex: 1,
        minWidth: 0,
        gap: 3,
    },
    previewName: {
        fontFamily: DISPLAY_FONT,
        fontWeight: "600",
    },
    previewAddedBy: {
        fontWeight: "500",
    },
    sliderRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        marginTop: SPACING.l,
    },
    slider: {
        flex: 1,
        height: 48,
    },
    small: {
        fontFamily: DISPLAY_FONT,
        fontSize: 14,
        fontWeight: "700",
    },
    large: {
        fontFamily: DISPLAY_FONT,
        fontSize: 24,
        fontWeight: "700",
    },
})
