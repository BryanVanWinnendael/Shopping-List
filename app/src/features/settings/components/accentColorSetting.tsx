import { StyleSheet, View } from "react-native"
import { Palette, PanelTop } from "lucide-react-native"
import ColorPicker from "@/components/color-picker/colorPicker"
import { AccentPreview } from "@/features/settings/components/colorPreviews"
import { useModalState } from "@/hooks/useModalState"
import { selectAccent, useSettingsStore } from "@/features/settings/useSettingsStore"
import CustomSwitch from "@/components/customSwitch"
import { PillButton, RowDivider } from "@/components/ui"
import { ROW_DIVIDER_INSET, SettingsRow, Swatch } from "@/features/settings/components/row"
import SettingsModal from "@/features/settings/components/settingsModal"
import { DEFAULT_ACOLOR } from "@/theme/tokens"

export default function AccentColorSetting() {
    const aColor = useSettingsStore(selectAccent)
    const aColorUse = useSettingsStore((state) => state.aColorUse)
    const setAColor = useSettingsStore((state) => state.setAColor)
    const setAColorUse = useSettingsStore((state) => state.setAColorUse)

    const { visible: modalVisible, open: openModal, close: closeModal } = useModalState()

    const resetToDefault = () => {
        setAColor(DEFAULT_ACOLOR)
        closeModal()
    }

    return (
        <View>
            <SettingsRow
                Icon={Palette}
                tint="mint"
                title="Accent color"
                subtitle="The color of buttons and highlights"
                right={<Swatch color={aColor} label="Edit accent color" onPress={openModal} />}
            />

            <RowDivider inset={ROW_DIVIDER_INSET} />

            <SettingsRow
                Icon={PanelTop}
                tint="sky"
                title="Accent color on the header"
                subtitle="Applies the accent color to the app header"
                right={
                    <CustomSwitch
                        value={aColorUse.header}
                        onChange={(header) => setAColorUse({ ...aColorUse, header })}
                    />
                }
            />

            <SettingsModal
                visible={modalVisible}
                onClose={closeModal}
                title="Accent color"
                subtitle="Pick the color of buttons and highlights"
                actions={
                    <>
                        <PillButton label="Reset" variant="ghost" onPress={resetToDefault} style={styles.flex1} />
                        <PillButton label="Done" onPress={closeModal} style={styles.flex1} />
                    </>
                }
            >
                <ColorPicker
                    value={aColor}
                    onChange={setAColor}
                    renderPreview={(color) => <AccentPreview color={color} />}
                />
            </SettingsModal>
        </View>
    )
}

const styles = StyleSheet.create({
    flex1: {
        flex: 1,
    },
})
