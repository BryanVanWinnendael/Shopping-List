import { StyleSheet, Text, View } from "react-native"
import ColorPicker from "@/components/color-picker/colorPicker"
import { UserPreview } from "@/features/settings/components/colorPreviews"
import { useModalState } from "@/hooks/useModalState"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import { User } from "@/types"
import useThemes from "@/theme/useThemes"
import { PillButton } from "@/components/ui"
import { ROW_DIVIDER_INSET, Swatch } from "@/features/settings/components/row"
import SettingsModal from "@/features/settings/components/settingsModal"
import { SPACING } from "@/theme/tokens"

type Props = {
    user: User
}

export default function UserColor({ user }: Props) {
    const { vars } = useThemes()
    const userColors = useSettingsStore((state) => state.userColors)
    const setUserColors = useSettingsStore((state) => state.setUserColors)

    const { visible: modalVisible, open: openModal, close: closeModal } = useModalState()

    const resetColor = vars.secondaryTextColor

    const onColorPick = (hex: string) => {
        setUserColors({
            ...userColors,
            colors: {
                ...userColors.colors,
                [user]: hex,
            },
        })
    }

    const resetToDefault = () => {
        const newColors = {
            ...userColors.colors,
        }

        delete newColors[user]

        setUserColors({
            ...userColors,
            colors: newColors,
        })

        closeModal()
    }

    const current = userColors.colors[user] ?? resetColor

    return (
        <View style={styles.row}>
            <Text style={[styles.title, { color: current }]}>{user}</Text>

            <Swatch color={current} label={`Edit color for ${user}`} onPress={openModal} />

            <SettingsModal
                visible={modalVisible}
                onClose={closeModal}
                title={`${user}'s color`}
                subtitle="Used for their name on list items"
                actions={
                    <>
                        <PillButton label="Reset" variant="ghost" onPress={resetToDefault} style={styles.flex1} />
                        <PillButton label="Done" onPress={closeModal} style={styles.flex1} />
                    </>
                }
            >
                <ColorPicker
                    value={current}
                    onChange={onColorPick}
                    renderPreview={(color) => <UserPreview color={color} user={user} />}
                />
            </SettingsModal>
        </View>
    )
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        minHeight: 56,
        paddingLeft: ROW_DIVIDER_INSET,
        paddingRight: SPACING.l,
        paddingVertical: SPACING.s,
    },
    title: {
        fontWeight: "600",
        fontSize: 16,
    },
    flex1: {
        flex: 1,
    },
})
