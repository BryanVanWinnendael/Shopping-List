import { ReactNode, RefObject } from "react"
import { ScrollView, StyleSheet, Text, View } from "react-native"
import Animated, { FadeIn, FadeOut } from "react-native-reanimated"
import { PressableScale } from "pressto"
import AppBottomSheet, { BottomSheetRef } from "@/components/native/bottom-sheet/appBottomSheet"
import SheetHeader from "@/components/recipes/sheetHeader"
import { DisplayText, PillButton } from "@/components/ui"
import useThemes from "@/hooks/themes/useThemes"
import { SPACING } from "@/lib/theme"

const SNAP_POINTS = ["50%", "80%"]

/** Side padding of the sheet; rows that swipe run under it to the edges. */
export const SHEET_INSET = 20

const showLabel = (total: number | null) => {
    if (total === null) return "Show recipes"
    if (total === 0) return "No recipes match"
    return `Show ${total} ${total === 1 ? "recipe" : "recipes"}`
}

type Props = {
    sheetRef: RefObject<BottomSheetRef | null>
    /** How many filters are on. */
    count: number
    /** How many recipes are left with these filters. Null while unknown. */
    total: number | null
    onClear: () => void
    children: ReactNode
}

/** Every choice filters the list right away; the button says how many recipes are left. */
export default function FilterSheet({ sheetRef, count, total, onClear, children }: Props) {
    const { vars } = useThemes()
    const close = () => sheetRef.current?.close()

    return (
        <AppBottomSheet
            ref={sheetRef}
            index={-1}
            snapPoints={SNAP_POINTS}
            enablePanDownToClose
            onClose={close}
            backgroundMode="adaptive"
        >
            <View style={styles.container}>
                <SheetHeader
                    title="Filter recipes"
                    right={
                        count > 0 ? (
                            <Animated.View entering={FadeIn.duration(150)} exiting={FadeOut.duration(120)}>
                                <PressableScale
                                    onPress={onClear}
                                    hitSlop={10}
                                    accessibilityRole="button"
                                    accessibilityLabel="Clear all filters"
                                    style={styles.clear}
                                >
                                    <DisplayText style={[styles.clearText, { color: vars.accentColor }]}>
                                        Clear
                                    </DisplayText>
                                </PressableScale>
                            </Animated.View>
                        ) : null
                    }
                />

                <ScrollView
                    style={styles.scroll}
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                >
                    {children}
                </ScrollView>

                <View style={styles.footer}>
                    <PillButton label={showLabel(total)} variant={total === 0 ? "ghost" : "primary"} onPress={close} />
                </View>
            </View>
        </AppBottomSheet>
    )
}

/** One group of choices. The summary names what is picked, which may be swiped out of view. */
export function FilterSection({ title, summary, children }: { title: string; summary?: string; children: ReactNode }) {
    const { vars } = useThemes()

    return (
        <View style={styles.section}>
            <View style={styles.sectionHeader}>
                <DisplayText style={styles.sectionTitle}>{title}</DisplayText>
                {summary ? (
                    <Text numberOfLines={1} style={[styles.summary, { color: vars.secondaryTextColor }]}>
                        {summary}
                    </Text>
                ) : null}
            </View>
            {children}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    clear: {
        minHeight: 44,
        justifyContent: "center",
    },
    clearText: {
        fontSize: 16,
    },
    scroll: {
        flex: 1,
    },
    content: {
        gap: SPACING.xl,
        paddingHorizontal: SHEET_INSET,
        paddingTop: SPACING.s,
        paddingBottom: SPACING.l,
    },
    section: {
        gap: SPACING.m,
    },
    sectionHeader: {
        flexDirection: "row",
        alignItems: "baseline",
        justifyContent: "space-between",
        gap: SPACING.l,
    },
    sectionTitle: {
        fontSize: 17,
    },
    summary: {
        flexShrink: 1,
        fontSize: 14,
        fontWeight: "500",
    },
    footer: {
        paddingHorizontal: SHEET_INSET,
        paddingVertical: 10,
    },
})
