import { StyleSheet, View } from "react-native"
import { Palette } from "lucide-react-native"
import ColorPicker from "@/components/color-picker/colorPicker"
import { AccentPreview } from "@/components/color-picker/previews"
import { useModalState } from "@/hooks/useModalState"
import { useSettingsStore } from "@/stores/useSettingsStore"
import CustomSwitch from "@/components/customSwitch"
import { PillButton, RowDivider } from "@/components/ui"
import { ROW_DIVIDER_INSET, SettingsRow, Swatch } from "@/components/settings/row"
import SettingRow from "@/components/settings/notifications/settingsRow"
import SettingsModal from "@/components/settings/settingsModal"
import { DEFAULT_ACOLOR } from "@/lib/theme"

export default function AColor() {
    const aColor = useSettingsStore((state) => state.aColor)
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

            <SettingRow
                label="Accent color on the header"
                description="Applies the accent color to the app header."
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
