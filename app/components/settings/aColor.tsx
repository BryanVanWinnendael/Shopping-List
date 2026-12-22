import { useState } from "react"
import { StyleSheet, View } from "react-native"
import { Palette } from "lucide-react-native"
import ColorPicker, { type ColorFormatsObject, HueCircular, Panel1 } from "reanimated-color-picker"
import { useModalAnimation } from "@/hooks/useModalAnimation"
import * as Haptics from "expo-haptics"
import { useSettingsStore } from "@/stores/useSettingsStore"
import CustomSwitch from "@/components/customSwitch"
import { PillButton, RowDivider } from "@/components/ui"
import { ROW_DIVIDER_INSET, SettingsRow, Swatch } from "@/components/settings/row"
import SettingRow from "@/components/settings/notifications/settingsRow"
import SettingsModal from "@/components/settings/settingsModal"
import { BORDER_RADIUS_L, DEFAULT_ACOLOR, SPACING } from "@/lib/theme"

export default function AColor() {
    const aColor = useSettingsStore((state) => state.aColor)
    const aColorUse = useSettingsStore((state) => state.aColorUse)
    const setAColor = useSettingsStore((state) => state.setAColor)
    const setAColorUse = useSettingsStore((state) => state.setAColorUse)

    const { visible: modalVisible, open: openModal, close: closeModal, animatedStyle } = useModalAnimation()
    const [pickedColor, setPickedColor] = useState(aColor)

    const onColorPick = (color: ColorFormatsObject) => {
        setPickedColor(color.hex)
        setAColor(color.hex)

        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    }

    const resetToDefault = () => {
        setPickedColor(DEFAULT_ACOLOR)
        setAColor(DEFAULT_ACOLOR)
        closeModal()
    }

    return (
        <View>
            <SettingsRow
                Icon={Palette}
                tint="mint"
                title="Accent colour"
                subtitle="The colour of buttons and highlights"
                right={
                    <Swatch
                        color={aColor}
                        label="Edit accent colour"
                        onPress={() => {
                            setPickedColor(aColor)
                            openModal()
                        }}
                    />
                }
            />

            <RowDivider inset={ROW_DIVIDER_INSET} />

            <SettingRow
                label="Accent colour on the header"
                description="Applies the accent colour to the app header."
                value={aColorUse.header}
                onToggle={() =>
                    setAColorUse({
                        ...aColorUse,
                        header: !aColorUse.header,
                    })
                }
            />

            <SettingsModal
                visible={modalVisible}
                onClose={closeModal}
                animatedStyle={animatedStyle}
                title="Accent colour"
                subtitle="Pick the colour of buttons and highlights"
                actions={
                    <>
                        <PillButton label="Reset" variant="ghost" onPress={resetToDefault} style={styles.flex1} />
                        <PillButton label="Done" onPress={closeModal} style={styles.flex1} />
                    </>
                }
            >
                <View style={styles.colorPickerContainer}>
                    <ColorPicker
                        value={pickedColor}
                        sliderThickness={20}
                        thumbSize={24}
                        onCompleteJS={onColorPick}
                        boundedThumb
                        style={styles.colorPicker}
                    >
                        <HueCircular thumbShape="circle" containerStyle={styles.hueContainer}>
                            <Panel1 style={styles.panel} />
                        </HueCircular>
                    </ColorPicker>
                </View>
            </SettingsModal>
        </View>
    )
}

const styles = StyleSheet.create({
    flex1: {
        flex: 1,
    },
    colorPickerContainer: {
        marginTop: SPACING.xl,
        alignItems: "center",
    },
    colorPicker: {
        width: 280,
        height: 280,
    },
    hueContainer: {
        width: 280,
        height: 280,
        justifyContent: "center",
        alignItems: "center",
    },
    panel: {
        width: "72%",
        height: "72%",
        borderRadius: BORDER_RADIUS_L,
        alignSelf: "center",
    },
})
