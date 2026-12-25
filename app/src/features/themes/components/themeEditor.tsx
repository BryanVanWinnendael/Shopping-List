import { useState } from "react"
import { Alert, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"
import Animated, { FadeIn, SharedValue, useAnimatedStyle, useDerivedValue } from "react-native-reanimated"
import * as Haptics from "expo-haptics"
import uuid from "react-native-uuid"
import ColorPicker from "@/components/color-picker/colorPicker"
import AppSegmentedControl from "@/components/appSegmentedControl"
import { useInputStyle } from "@/features/recipes/components/form/formParts"
import SettingsModal from "@/features/settings/components/settingsModal"
import { switchTheme } from "@/features/themes/components/themeTransition"
import { PillButton } from "@/components/ui"
import useThemes from "@/theme/useThemes"
import {
    buildCustomPalette,
    DEFAULT_THEME_NAME,
    isLightGround,
    MAX_THEME_NAME_LENGTH,
    ThemeColors,
    withThemeColor,
} from "@/theme/customTheme"
import {
    BORDER_RADIUS_FULL,
    BORDER_RADIUS_L,
    BORDER_RADIUS_M,
    BORDER_RADIUS_S,
    COLOR_PRESETS,
    DISPLAY_FONT,
    GROUND_PRESETS,
    MOTION,
    SPACING,
} from "@/theme/tokens"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import { CustomTheme } from "@/types"

type Props = {
    visible: boolean
    onClose: () => void
    /** Leave out to make a new theme. */
    editing?: CustomTheme
}

const PARTS: { key: keyof ThemeColors; label: string }[] = [
    { key: "background", label: "Background" },
    { key: "surface", label: "Cards" },
    { key: "accent", label: "Accent" },
]
const PART_FADE_IN = FadeIn.duration(MOTION.state)
const PART_LABELS = PARTS.map((part) => part.label)

/** Makes or changes a theme: a name and up to three colors. A new one starts from the current look. */
export default function ThemeEditor({ visible, onClose, editing }: Props) {
    const { vars, appearance, theme } = useThemes()
    const inputStyle = useInputStyle()
    const saveCustomTheme = useSettingsStore((state) => state.saveCustomTheme)
    const deleteCustomTheme = useSettingsStore((state) => state.deleteCustomTheme)

    const [name, setName] = useState(editing?.name ?? "")
    const [partIndex, setPartIndex] = useState(0)
    const [colors, setColors] = useState<ThemeColors>(
        () => editing ?? { background: vars.backgroundColor, surface: null, accent: vars.accentColor }
    )

    const part = PARTS[partIndex].key

    const save = () => {
        const id = editing?.id ?? (`custom:${uuid.v4()}` as const)
        const { background, surface, accent } = colors

        saveCustomTheme({ id, name: name.trim() || DEFAULT_THEME_NAME, background, surface, accent })
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
        onClose()
        // A new theme is put on right away; an edited one only changes if it is on.
        if (!editing) void switchTheme(id)
    }

    const confirmDelete = () => {
        if (!editing) return

        Alert.alert(`Delete ${editing.name}?`, "You can't undo this.", [
            { text: "Cancel", style: "cancel" },
            {
                text: "Delete",
                style: "destructive",
                onPress: async () => {
                    onClose()
                    // Step over to the built-in theme closest to it first.
                    if (theme === editing.id) await switchTheme(isLightGround(editing.background) ? "light" : "dark")
                    deleteCustomTheme(editing.id)
                },
            },
        ])
    }

    return (
        <SettingsModal
            visible={visible}
            onClose={onClose}
            title={editing ? "Edit theme" : "New theme"}
            actions={
                <>
                    {editing ? (
                        <PillButton label="Delete" variant="danger" onPress={confirmDelete} style={styles.flex1} />
                    ) : (
                        <PillButton label="Cancel" variant="ghost" onPress={onClose} style={styles.flex1} />
                    )}
                    <PillButton label="Save" onPress={save} style={styles.flex1} />
                </>
            }
        >
            {/* Only scrolls on small screens, where not everything fits. */}
            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.content}
                alwaysBounceVertical={false}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
            >
                <TextInput
                    value={name}
                    onChangeText={setName}
                    placeholder={DEFAULT_THEME_NAME}
                    placeholderTextColor={vars.secondaryTextColor}
                    selectionColor={vars.accentColor}
                    keyboardAppearance={appearance}
                    returnKeyType="done"
                    maxLength={MAX_THEME_NAME_LENGTH}
                    accessibilityLabel="Theme name"
                    style={inputStyle}
                />

                <AppSegmentedControl
                    values={PART_LABELS}
                    selectedIndex={partIndex}
                    onChange={setPartIndex}
                    style={styles.parts}
                />

                {/* Each part has a picker of its own, so its color never glides through the preview. */}
                <Animated.View key={part} entering={PART_FADE_IN}>
                    <ColorPicker
                        value={colors[part] ?? buildCustomPalette(colors).surface}
                        onChange={(hex) => setColors((current) => withThemeColor(current, part, hex))}
                        presets={part === "accent" ? COLOR_PRESETS : GROUND_PRESETS}
                        renderPreview={(color) => <EditorPreview colors={colors} part={part} color={color} />}
                    />
                </Animated.View>
            </ScrollView>
        </SettingsModal>
    )
}

/** A piece of the shopping list in the new theme. Follows the finger, all on the UI thread. */
function EditorPreview({
    colors,
    part,
    color,
}: {
    colors: ThemeColors
    part: keyof ThemeColors
    color: SharedValue<string>
}) {
    const { vars } = useThemes()

    const ownSurface = buildCustomPalette(colors).surface

    const palette = useDerivedValue(() => {
        const hex = color.get()
        // Not touched yet: cards that follow the background keep doing so.
        const isUntouched = part === "surface" && colors.surface === null && hex === ownSurface
        return buildCustomPalette(isUntouched ? colors : withThemeColor(colors, part, hex))
    }, [colors, part, ownSurface])

    const groundStyle = useAnimatedStyle(() => ({ backgroundColor: palette.get().background }))
    const cardStyle = useAnimatedStyle(() => ({ backgroundColor: palette.get().surface }))
    const badgeStyle = useAnimatedStyle(() => ({ backgroundColor: palette.get().tints.mint }))
    const dotStyle = useAnimatedStyle(() => ({ backgroundColor: palette.get().dots.mint }))
    const titleStyle = useAnimatedStyle(() => ({ color: palette.get().label }))
    const bodyStyle = useAnimatedStyle(() => ({ color: palette.get().secondaryLabel }))
    const buttonStyle = useAnimatedStyle(() => ({ backgroundColor: palette.get().accent }))
    const buttonLabelStyle = useAnimatedStyle(() => ({ color: palette.get().onAccent }))

    return (
        <View>
            <Animated.View
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={[styles.ground, { borderColor: vars.secondaryBorderColor }, groundStyle]}
            >
                <Animated.View style={[styles.card, cardStyle]}>
                    <Animated.View style={[styles.badge, badgeStyle]}>
                        <Animated.View style={[styles.dot, dotStyle]} />
                    </Animated.View>

                    <View style={styles.flex1}>
                        <Animated.Text numberOfLines={1} style={[styles.product, titleStyle]}>
                            Tomatoes
                        </Animated.Text>
                        <Animated.Text numberOfLines={1} style={[styles.detail, bodyStyle]}>
                            For the soup
                        </Animated.Text>
                    </View>

                    <Animated.View style={[styles.button, buttonStyle]}>
                        <Animated.Text style={[styles.buttonLabel, buttonLabelStyle]}>Add</Animated.Text>
                    </Animated.View>
                </Animated.View>
            </Animated.View>

            <Text style={[styles.hint, { color: vars.secondaryTextColor }]}>
                Text and buttons adjust so they stay readable.
            </Text>
        </View>
    )
}

const styles = StyleSheet.create({
    flex1: {
        flex: 1,
    },
    // Out to the edges of the dialog, so nothing is cut off while a thumb is lifted.
    scrollView: {
        flexGrow: 0,
        flexShrink: 1,
        marginTop: SPACING.l,
        marginHorizontal: -SPACING.xl,
    },
    content: {
        paddingHorizontal: SPACING.xl,
        paddingBottom: SPACING.xs,
    },
    parts: {
        marginTop: SPACING.m,
    },
    ground: {
        padding: SPACING.m,
        borderRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
        borderWidth: StyleSheet.hairlineWidth,
    },
    card: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        padding: SPACING.m,
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
    },
    badge: {
        width: 36,
        height: 36,
        borderRadius: BORDER_RADIUS_S,
        borderCurve: "continuous",
        alignItems: "center",
        justifyContent: "center",
    },
    dot: {
        width: 14,
        height: 14,
        borderRadius: BORDER_RADIUS_FULL,
    },
    product: {
        fontFamily: DISPLAY_FONT,
        fontSize: 16,
        fontWeight: "700",
    },
    detail: {
        marginTop: 1,
        fontSize: 13,
    },
    button: {
        height: 34,
        justifyContent: "center",
        paddingHorizontal: SPACING.l,
        borderRadius: BORDER_RADIUS_FULL,
    },
    buttonLabel: {
        fontFamily: DISPLAY_FONT,
        fontSize: 14,
        fontWeight: "700",
    },
    hint: {
        marginTop: SPACING.s,
        fontSize: 13,
        textAlign: "center",
    },
})
