import { useState } from "react"
import { StyleSheet, Text, View } from "react-native"
import ColorPicker, { type ColorFormatsObject, HueCircular, Panel1 } from "reanimated-color-picker"
import { useModalAnimation } from "@/hooks/useModalAnimation"
import * as Haptics from "expo-haptics"
import { useSettingsStore } from "@/stores/useSettingsStore"
import { User } from "@/types"
import useThemes from "@/hooks/themes/useThemes"
import { PillButton } from "@/components/ui"
import { ROW_DIVIDER_INSET, Swatch } from "@/components/settings/row"
import SettingsModal from "@/components/settings/settingsModal"
import { BORDER_RADIUS_L, SPACING } from "@/lib/theme"

type Props = {
    user: User
}

export default function UserColor({ user }: Props) {
    const { vars } = useThemes()
    const userColors = useSettingsStore((state) => state.userColors)
    const setUserColors = useSettingsStore((state) => state.setUserColors)

    const { visible: modalVisible, open: openModal, close: closeModal, animatedStyle } = useModalAnimation()

    const resetColor = vars.secondaryTextColor

    const [pickedColor, setPickedColor] = useState(userColors.colors[user] ? userColors.colors[user] : resetColor)

    const onColorPick = (color: ColorFormatsObject) => {
        setUserColors({
            ...userColors,
            colors: {
                ...userColors.colors,
                [user]: color.hex,
            },
        })

        setPickedColor(color.hex)

        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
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

        setPickedColor(resetColor)
        closeModal()
    }

    const current = userColors.colors[user] ?? resetColor

    return (
        <View style={styles.row}>
            <Text style={[styles.title, { color: current }]}>{user}</Text>

            <Swatch
                color={current}
                label={`Edit colour for ${user}`}
                onPress={() => {
                    setPickedColor(userColors.colors[user] ?? resetColor)
                    openModal()
                }}
            />

            <SettingsModal
                visible={modalVisible}
                onClose={closeModal}
                animatedStyle={animatedStyle}
                title={`${user}'s colour`}
                subtitle="Used for their name on list items"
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
        borderRadius: BORDER_RADIUS_L,
        width: "72%",
        height: "72%",
        alignSelf: "center",
    },
})
