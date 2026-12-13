import { useState } from "react"
import { Modal, StyleSheet, Text, View } from "react-native"
import Slider from "@react-native-community/slider"
import Animated from "react-native-reanimated"
import { useModalAnimation } from "@/hooks/useModalAnimation"
import * as Haptics from "expo-haptics"
import { BlurView } from "expo-blur"
import LiquidGlassView from "@/components/native/liquidGlassView"
import CategoryIcon from "@/components/categoryIcon"
import { useSettingsStore } from "@/stores/useSettingsStore"
import { PressableScale } from "pressto"
import useThemes from "@/hooks/themes/useThemes"
import { DEFAULT_FONT_SIZE, MAX_FONT_SIZE, MIN_FONT_SIZE } from "@/lib/constants"
import { Type, X } from "lucide-react-native"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_L, BORDER_RADIUS_M, SHEET_CTA_HEIGHT } from "@/lib/theme"

export default function FontSize() {
    const { vars, theme, appearance } = useThemes()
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
        <View
            style={[
                styles.container,
                {
                    backgroundColor: vars.groupedCellColor,
                },
            ]}
        >
            <View style={styles.row}>
                <View style={styles.titleContainer}>
                    <View style={[styles.iconWrapper, { backgroundColor: vars.accentColor }]}>
                        <Type size={18} strokeWidth={2} color="#FFFFFF" />
                    </View>

                    <View>
                        <Text
                            style={[
                                styles.title,
                                {
                                    color: vars.textColor,
                                },
                            ]}
                        >
                            Font Size
                        </Text>

                        <Text
                            style={[
                                styles.subtitle,
                                {
                                    color: vars.secondaryTextColor,
                                },
                            ]}
                        >
                            Customize product text size
                        </Text>
                    </View>
                </View>

                <LiquidGlassView style={styles.editGlass} isInteractive>
                    <PressableScale
                        onPress={() => {
                            // Start from the saved size (it may have loaded after mount, or a previous edit was cancelled).
                            setTempFontSize(fontSize)
                            openModal()
                        }}
                        style={styles.editButton}
                    >
                        <Text style={[styles.editText, { color: vars.textColor }]}>Edit</Text>
                    </PressableScale>
                </LiquidGlassView>
            </View>

            <Modal visible={modalVisible} transparent animationType="fade" onRequestClose={closeModal}>
                <BlurView intensity={24} tint={appearance} style={styles.modalOverlay}>
                    <Animated.View style={[styles.animatedModal, animatedStyle]}>
                        <LiquidGlassView style={styles.modalContent}>
                            <View style={styles.modalHeader}>
                                <View>
                                    <Text style={[styles.modalTitle, { color: vars.textColor }]}>Font Size</Text>

                                    <Text
                                        style={[
                                            styles.modalSubtitle,
                                            {
                                                color: vars.secondaryTextColor,
                                            },
                                        ]}
                                    >
                                        Customize product text size
                                    </Text>
                                </View>

                                <LiquidGlassView style={styles.closeGlass} isInteractive>
                                    <PressableScale onPress={closeModal} style={styles.closeButton}>
                                        <X size={17} strokeWidth={2} color={vars.textColor} />
                                    </PressableScale>
                                </LiquidGlassView>
                            </View>

                            <View style={styles.sliderContainer}>
                                <Slider
                                    style={styles.slider}
                                    minimumValue={MIN_FONT_SIZE}
                                    maximumValue={MAX_FONT_SIZE}
                                    maximumTrackTintColor={vars.secondaryBackgroundColor}
                                    step={1}
                                    value={tempFontSize}
                                    onValueChange={(val) => setTempFontSize(Math.round(val))}
                                    minimumTrackTintColor={vars.accentColor}
                                    onSlidingStart={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
                                />
                            </View>

                            <LiquidGlassView style={styles.previewContainer}>
                                <View style={styles.previewRow}>
                                    <View style={styles.previewIcon}>
                                        <CategoryIcon category="remaining" />
                                    </View>

                                    <View
                                        style={[
                                            styles.previewTextWrapper,
                                            {
                                                borderColor: vars.borderColor,
                                            },
                                        ]}
                                    >
                                        <Text
                                            style={[
                                                styles.previewText,
                                                {
                                                    fontSize: getTextSize,
                                                    color: vars.textColor,
                                                },
                                            ]}
                                            numberOfLines={1}
                                            adjustsFontSizeToFit
                                        >
                                            Font size preview
                                        </Text>

                                        <Text
                                            style={[
                                                styles.previewAddedBy,
                                                {
                                                    fontSize: getLabelSize,
                                                    color: vars.secondaryTextColor,
                                                },
                                            ]}
                                        >
                                            added by
                                        </Text>
                                    </View>
                                </View>
                            </LiquidGlassView>

                            <View style={styles.actions}>
                                <LiquidGlassView style={styles.secondaryGlass} isInteractive>
                                    <PressableScale onPress={resetFontSize} style={styles.secondaryButton}>
                                        <Text style={[styles.resetText, { color: vars.textColor }]}>Reset</Text>
                                    </PressableScale>
                                </LiquidGlassView>

                                <PressableScale
                                    onPress={applyFontSize}
                                    style={[
                                        styles.primaryButton,
                                        {
                                            backgroundColor: vars.accentColor,
                                        },
                                    ]}
                                >
                                    <Text style={styles.doneText}>Done</Text>
                                </PressableScale>
                            </View>
                        </LiquidGlassView>
                    </Animated.View>
                </BlurView>
            </Modal>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        borderRadius: 26,
        borderCurve: "continuous",
        paddingHorizontal: 18,
        paddingVertical: 18,
        marginHorizontal: 16,
        overflow: "hidden",
    },
    row: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    titleContainer: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        flex: 1,
        paddingRight: 16,
    },
    iconWrapper: {
        width: 30,
        height: 30,
        borderRadius: 7,
        borderCurve: "continuous",
        justifyContent: "center",
        alignItems: "center",
    },
    title: {
        fontWeight: "700",
        fontSize: 18,
    },
    subtitle: {
        marginTop: 2,
        fontSize: 13,
    },
    editText: {
        fontSize: 13,
        fontWeight: "600",
    },
    editGlass: {
        height: 36,
        minWidth: 58,
        borderRadius: BORDER_RADIUS_FULL,
        borderWidth: 1,
        overflow: "hidden",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
        elevation: 2,
    },
    editButton: {
        height: 36,
        minWidth: 58,
        paddingHorizontal: 14,
        alignItems: "center",
        justifyContent: "center",
    },
    modalOverlay: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 12,
    },
    animatedModal: {
        width: "100%",
        maxWidth: 420,
        maxHeight: "90%",
    },
    modalContent: {
        width: "100%",
        borderRadius: BORDER_RADIUS_L,
        borderWidth: 1,
        padding: 22,
        overflow: "hidden",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
        elevation: 2,
    },
    modalHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-start",
    },
    modalTitle: {
        fontSize: 24,
        fontWeight: "700",
    },
    modalSubtitle: {
        marginTop: 4,
        fontSize: 14,
    },
    closeGlass: {
        width: 36,
        height: 36,
        borderRadius: BORDER_RADIUS_FULL,
        borderWidth: 1,
        overflow: "hidden",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 2,
    },
    closeButton: {
        width: 36,
        height: 36,
        justifyContent: "center",
        alignItems: "center",
    },
    sliderContainer: {
        marginTop: 24,
    },
    slider: {
        width: "100%",
        height: 48,
    },
    previewContainer: {
        minHeight: 110,
        borderRadius: BORDER_RADIUS_M,
        borderWidth: 1,
        paddingHorizontal: 12,
        marginTop: 24,
        overflow: "hidden",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
        elevation: 2,
    },
    previewRow: {
        flexDirection: "row",
        paddingVertical: 12,
        alignItems: "flex-start",
        gap: 8,
    },
    previewIcon: {
        width: 48,
        alignItems: "center",
        justifyContent: "flex-start",
        paddingTop: 4,
    },
    previewTextWrapper: {
        flex: 1,
        borderBottomWidth: 1,
        justifyContent: "center",
    },
    previewText: {},
    previewAddedBy: {
        marginTop: 8,
        textAlign: "right",
    },
    actions: {
        flexDirection: "row",
        gap: 10,
        marginTop: 20,
    },
    secondaryGlass: {
        flex: 1,
        minHeight: SHEET_CTA_HEIGHT,
        borderRadius: BORDER_RADIUS_M,
        borderWidth: 1,
        overflow: "hidden",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
        elevation: 2,
    },
    secondaryButton: {
        flex: 1,
        minHeight: SHEET_CTA_HEIGHT,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 14,
    },
    resetText: {
        fontSize: 14,
        fontWeight: "600",
    },
    primaryButton: {
        flex: 1,
        minHeight: SHEET_CTA_HEIGHT,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: BORDER_RADIUS_M,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
        elevation: 2,
    },
    doneText: {
        color: "#fff",
        fontWeight: "700",
        fontSize: 15,
    },
})
