import { RefObject, useEffect, useState } from "react"
import { ScrollView, StyleSheet, Text, View } from "react-native"
import ExpoBottomSheet from "@expo/ui/community/bottom-sheet"
import { Plus } from "lucide-react-native"

import { useSettingsStore } from "@/stores/useSettingsStore"
import { CustomTheme } from "@/types"
import { THEMES } from "@/lib/constants"
import useThemes, { GARDEN_PALETTE } from "@/hooks/themes/useThemes"
import { buildCustomPalette } from "@/lib/customTheme"
import { registerThemesSheet } from "@/lib/themesSheet"
import { BORDER_RADIUS_M, DEFAULT_ACOLOR, DISPLAY_FONT, GARDEN_GREEN_DARK, SPACING } from "@/lib/theme"
import AppBottomSheet from "@/components/native/bottom-sheet/appBottomSheet"
import ThemeEditor from "@/components/themes/themeEditor"
import ThemeTile, { ThemePreview } from "@/components/themes/themeTile"
import { switchTheme } from "@/components/themes/themeTransition"

type Props = {
    close: () => void
    sheetRef: RefObject<ExpoBottomSheet | null>
}

// Two rows of tiles fit in the small sheet; it scrolls when there are more.
const SNAP_POINTS = ["48%"]
const TALL_SNAP_POINTS = ["70%"]
const TILES_IN_SMALL_SHEET = 6

export default function BottomSheet({ close, sheetRef }: Props) {
    const { vars } = useThemes()
    const theme = useSettingsStore((state) => state.theme)
    const customThemes = useSettingsStore((state) => state.customThemes)

    // A new `session` starts the editor afresh; it keeps its content while it slides away.
    const [editor, setEditor] = useState<{ session: number; open: boolean; editing?: CustomTheme }>({
        session: 0,
        open: false,
    })

    useEffect(() => {
        registerThemesSheet(() => sheetRef.current?.expand())
        return () => registerThemesSheet(null)
    }, [sheetRef])

    const openEditor = (editing?: CustomTheme) =>
        setEditor((current) => ({ session: current.session + 1, open: true, editing }))
    const closeEditor = () => setEditor((current) => ({ ...current, open: false }))

    const tileCount = THEMES.length + customThemes.length + 1

    return (
        <AppBottomSheet
            ref={sheetRef}
            index={-1}
            snapPoints={tileCount > TILES_IN_SMALL_SHEET ? TALL_SNAP_POINTS : SNAP_POINTS}
            enablePanDownToClose
            onClose={close}
            backgroundMode="adaptive"
        >
            <ScrollView
                alwaysBounceVertical={false}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.container}
            >
                <Text accessibilityRole="header" style={[styles.sheetTitle, { color: vars.textColor }]}>
                    Appearance
                </Text>

                <View style={styles.options}>
                    {/* A tap plays the circular reveal from the top-left corner (themeTransition.tsx). */}
                    {THEMES.map((item) => (
                        <ThemeTile
                            key={item.key}
                            label={item.label}
                            accessibilityLabel={`${item.label} appearance`}
                            selected={theme === item.key}
                            onPress={() => void switchTheme(item.key)}
                        >
                            <ThemePreview
                                palette={GARDEN_PALETTE[item.key]}
                                accent={item.key === "light" ? DEFAULT_ACOLOR : GARDEN_GREEN_DARK}
                            />
                        </ThemeTile>
                    ))}

                    {customThemes.map((item) => {
                        const palette = buildCustomPalette(item)

                        return (
                            <ThemeTile
                                key={item.id}
                                label={item.name}
                                accessibilityLabel={`${item.name}, your own theme`}
                                selected={theme === item.id}
                                onPress={() => void switchTheme(item.id)}
                                onEdit={() => openEditor(item)}
                            >
                                <ThemePreview palette={palette} accent={palette.accent} />
                            </ThemeTile>
                        )
                    })}

                    <ThemeTile label="New theme" accessibilityLabel="Make a new theme" onPress={() => openEditor()}>
                        <View style={[styles.newTile, { backgroundColor: vars.secondaryBackgroundColor }]}>
                            <View style={[styles.plus, { backgroundColor: vars.accentColor }]}>
                                <Plus size={22} color={vars.onAccentColor} strokeWidth={2.6} />
                            </View>
                        </View>
                    </ThemeTile>
                </View>
            </ScrollView>

            {editor.session > 0 && (
                <ThemeEditor
                    key={editor.session}
                    visible={editor.open}
                    editing={editor.editing}
                    onClose={closeEditor}
                />
            )}
        </AppBottomSheet>
    )
}

const styles = StyleSheet.create({
    container: {
        // The tiles bring half of their gap themselves.
        paddingHorizontal: SPACING.l - SPACING.m / 2,
        paddingTop: SPACING.s,
        paddingBottom: SPACING.xxl,
    },
    sheetTitle: {
        fontFamily: DISPLAY_FONT,
        fontSize: 22,
        fontWeight: "800",
        letterSpacing: -0.3,
        marginHorizontal: 4 + SPACING.m / 2,
        marginBottom: SPACING.l,
    },
    options: {
        flexDirection: "row",
        flexWrap: "wrap",
        rowGap: SPACING.l,
    },
    newTile: {
        height: 92,
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
        alignItems: "center",
        justifyContent: "center",
    },
    plus: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: "center",
        justifyContent: "center",
    },
})
