import { useRef, useState } from "react"
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"
import { ChevronDown, ChevronUp, ListFilter, Search } from "lucide-react-native"
import Animated, { FadeIn, FadeOut } from "react-native-reanimated"
import { PressableScale } from "pressto"
import AppBottomSheet, { BottomSheetRef } from "@/components/native/bottom-sheet/appBottomSheet"
import LiquidGlassView from "@/components/native/liquidGlassView"
import { Card, Chip, DisplayText, PillButton } from "@/components/ui"
import useThemes from "@/hooks/themes/useThemes"
import { COURSES, DISHES, KITCHENS, SPECIALS } from "@/lib/constants"
import {
    BORDER_RADIUS_FULL,
    DISPLAY_FONT,
    DOCK_BOTTOM,
    DOCK_GAP,
    DOCK_SIDE,
    FAB_ICON_SIZE,
    FAB_SIZE,
    SPACING,
} from "@/lib/theme"
import { OnlineRecipeFilter } from "@/types/generated/models/online_recipe_filter"

type FilterGroup = keyof OnlineRecipeFilter

type Option = { value: string; label: string }

// Order here is the order the groups stack in the sheet.
const GROUPS: { key: FilterGroup; label: string; options: Option[] }[] = [
    { key: "kitchens", label: "Kitchen", options: KITCHENS },
    { key: "courses", label: "Course", options: COURSES },
    { key: "dishes", label: "Dish", options: DISHES },
    { key: "specials", label: "Dietary", options: SPECIALS },
]

const EMPTY_FILTER: OnlineRecipeFilter = { kitchens: [], courses: [], dishes: [], specials: [] }

const countAll = (filter: OnlineRecipeFilter) => GROUPS.reduce((total, group) => total + filter[group.key].length, 0)

// Selection order carries no meaning, so compare as sets: re-picking the same
// values in a different order should not trigger a reload.
const isDifferent = (a: OnlineRecipeFilter, b: OnlineRecipeFilter) =>
    GROUPS.some((group) => {
        const left = a[group.key]
        const right = b[group.key]

        return left.length !== right.length || left.some((value) => !right.includes(value))
    })

const summarise = (group: (typeof GROUPS)[number], selected: string[]) => {
    if (!selected.length) return "Any"
    if (selected.length === 1) return group.options.find((option) => option.value === selected[0])?.label ?? "Any"

    return `${selected.length} selected`
}

type Props = {
    filter: OnlineRecipeFilter
    onApply: (filter: OnlineRecipeFilter) => void
}

export default function OnlineRecipeFilters({ filter, onApply }: Props) {
    const { vars, appearance } = useThemes()
    const sheetRef = useRef<BottomSheetRef>(null)

    // Selections are staged here and applied once on close, so tapping through
    // the list costs one request instead of one per chip.
    const [draft, setDraft] = useState(filter)
    const draftRef = useRef(draft)

    // One group at a time: the dish list alone is 40 rows.
    const [openGroup, setOpenGroup] = useState<FilterGroup | null>(null)
    const [search, setSearch] = useState("")

    const appliedCount = countAll(filter)
    const draftCount = countAll(draft)

    const open = () => {
        // Re-sync so the sheet always opens on what is actually applied.
        draftRef.current = filter
        setDraft(filter)
        setOpenGroup(null)
        setSearch("")

        sheetRef.current?.expand()
    }

    const update = (next: OnlineRecipeFilter) => {
        draftRef.current = next
        setDraft(next)
    }

    const toggle = (group: FilterGroup, value: string) => {
        const current = draftRef.current[group]

        update({
            ...draftRef.current,
            [group]: current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
        })
    }

    const toggleGroup = (key: FilterGroup) => {
        setSearch("")
        setOpenGroup((prev) => (prev === key ? null : key))
    }

    // Runs for the pan-down gesture and the backdrop too, so every way out of
    // the sheet applies whatever is staged.
    // The native sheet only fires onClose for user dismissals, so "Show results"
    // applies directly. Tracking what was last applied keeps a sheet that also
    // fires onClose on programmatic close from sending the request twice.
    const appliedRef = useRef(filter)
    appliedRef.current = filter

    const handleClose = () => {
        setOpenGroup(null)
        setSearch("")

        if (isDifferent(draftRef.current, appliedRef.current)) {
            appliedRef.current = draftRef.current
            onApply(draftRef.current)
        }
    }

    const showResults = () => {
        handleClose()
        sheetRef.current?.close()
    }

    return (
        <>
            <View style={styles.buttonWrapper}>
                <LiquidGlassView style={styles.button} isInteractive>
                    <PressableScale
                        onPress={open}
                        accessibilityRole="button"
                        accessibilityLabel={appliedCount ? `Filter recipes, ${appliedCount} active` : "Filter recipes"}
                        style={styles.pressable}
                    >
                        <ListFilter size={FAB_ICON_SIZE - 2} strokeWidth={2.2} color={vars.textColor} />
                    </PressableScale>

                    {appliedCount > 0 && (
                        <Animated.View
                            pointerEvents="none"
                            entering={FadeIn.duration(120)}
                            exiting={FadeOut.duration(120)}
                            style={[
                                styles.badge,
                                { backgroundColor: vars.accentColor, borderColor: vars.surfaceColor },
                            ]}
                        >
                            <Text style={[styles.badgeText, { color: vars.onAccentColor }]}>{appliedCount}</Text>
                        </Animated.View>
                    )}
                </LiquidGlassView>
            </View>

            <AppBottomSheet
                ref={sheetRef}
                index={-1}
                snapPoints={["50%", "80%"]}
                enablePanDownToClose
                onClose={handleClose}
                backgroundMode="adaptive"
            >
                <KeyboardAvoidingView
                    style={styles.container}
                    behavior={Platform.OS === "ios" ? "padding" : undefined}
                    keyboardVerticalOffset={0}
                >
                    <View style={styles.inner}>
                        <View style={styles.header}>
                            <DisplayText style={styles.headerTitle}>Filter recipes</DisplayText>

                            <Text style={[styles.headerCount, { color: vars.secondaryTextColor }]}>
                                {draftCount ? `${draftCount} selected` : "No filters selected"}
                            </Text>
                        </View>

                        <ScrollView
                            style={styles.scrollView}
                            contentContainerStyle={styles.scrollContent}
                            showsVerticalScrollIndicator={false}
                            keyboardShouldPersistTaps="handled"
                            keyboardDismissMode="interactive"
                        >
                            {GROUPS.map((group) => {
                                const selected = draft[group.key]
                                const expanded = openGroup === group.key

                                const query = search.trim().toLowerCase()
                                const visible = query
                                    ? group.options.filter((option) => option.label.toLowerCase().includes(query))
                                    : group.options

                                return (
                                    <Card key={group.key} style={styles.group}>
                                        <PressableScale
                                            onPress={() => toggleGroup(group.key)}
                                            accessibilityRole="button"
                                            accessibilityState={{ expanded }}
                                            accessibilityLabel={`${group.label}, ${summarise(group, selected)}`}
                                            style={styles.groupHeader}
                                        >
                                            <DisplayText style={styles.groupLabel}>{group.label}</DisplayText>

                                            <View style={styles.groupRight}>
                                                <Text
                                                    style={[
                                                        styles.groupSummary,
                                                        {
                                                            color: selected.length
                                                                ? vars.accentColor
                                                                : vars.secondaryTextColor,
                                                        },
                                                    ]}
                                                    numberOfLines={1}
                                                >
                                                    {summarise(group, selected)}
                                                </Text>

                                                {expanded ? (
                                                    <ChevronUp
                                                        size={18}
                                                        strokeWidth={2.2}
                                                        color={vars.secondaryTextColor}
                                                    />
                                                ) : (
                                                    <ChevronDown
                                                        size={18}
                                                        strokeWidth={2.2}
                                                        color={vars.secondaryTextColor}
                                                    />
                                                )}
                                            </View>
                                        </PressableScale>

                                        {expanded && (
                                            <View style={styles.panel}>
                                                <View
                                                    style={[
                                                        styles.searchRow,
                                                        { backgroundColor: vars.secondaryBackgroundColor },
                                                    ]}
                                                >
                                                    <Search
                                                        size={16}
                                                        strokeWidth={2.2}
                                                        color={vars.secondaryTextColor}
                                                    />

                                                    <TextInput
                                                        value={search}
                                                        onChangeText={setSearch}
                                                        placeholder={`Search ${group.label.toLowerCase()}`}
                                                        placeholderTextColor={vars.secondaryTextColor}
                                                        autoCorrect={false}
                                                        autoCapitalize="none"
                                                        returnKeyType="search"
                                                        keyboardAppearance={appearance}
                                                        selectionColor={vars.accentColor}
                                                        style={[styles.searchInput, { color: vars.textColor }]}
                                                    />
                                                </View>

                                                <View style={styles.chips}>
                                                    {visible.map((option) => (
                                                        <Chip
                                                            key={option.value}
                                                            label={option.label}
                                                            active={selected.includes(option.value)}
                                                            onPress={() => toggle(group.key, option.value)}
                                                        />
                                                    ))}
                                                </View>

                                                {!visible.length && (
                                                    <Text style={[styles.empty, { color: vars.secondaryTextColor }]}>
                                                        No matches
                                                    </Text>
                                                )}
                                            </View>
                                        )}
                                    </Card>
                                )
                            })}
                        </ScrollView>

                        <View style={styles.footer}>
                            <PillButton
                                label="Clear"
                                variant="ghost"
                                onPress={() => update(EMPTY_FILTER)}
                                disabled={draftCount === 0}
                                style={styles.clearButton}
                            />

                            <PillButton label="Show results" onPress={showResults} style={styles.applyButton} />
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </AppBottomSheet>
        </>
    )
}

const styles = StyleSheet.create({
    buttonWrapper: {
        position: "absolute",
        bottom: DOCK_BOTTOM + FAB_SIZE + DOCK_GAP,
        right: DOCK_SIDE,
        zIndex: 1,
    },
    button: {
        width: FAB_SIZE,
        height: FAB_SIZE,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: BORDER_RADIUS_FULL,
    },
    pressable: {
        alignItems: "center",
        justifyContent: "center",
        width: FAB_SIZE,
        height: FAB_SIZE,
    },
    badge: {
        position: "absolute",
        top: -4,
        right: -4,
        minWidth: 22,
        height: 22,
        borderRadius: BORDER_RADIUS_FULL,
        borderWidth: 2,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 5,
    },
    badgeText: {
        fontFamily: DISPLAY_FONT,
        fontSize: 12,
        fontWeight: "700",
    },
    container: {
        flex: 1,
    },
    inner: {
        flex: 1,
    },
    header: {
        paddingHorizontal: SPACING.l + 4,
        paddingTop: SPACING.xl,
        paddingBottom: SPACING.m,
    },
    headerTitle: {
        fontSize: 22,
        letterSpacing: -0.3,
    },
    headerCount: {
        marginTop: 2,
        fontSize: 14,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: SPACING.l,
        paddingTop: SPACING.xs,
        paddingBottom: 100,
        gap: SPACING.m,
    },
    group: {
        padding: 0,
    },
    groupHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        minHeight: 56,
        paddingHorizontal: 18,
    },
    groupLabel: {
        fontSize: 17,
    },
    groupRight: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        flexShrink: 1,
        marginLeft: SPACING.m,
    },
    groupSummary: {
        fontSize: 15,
        fontWeight: "500",
        flexShrink: 1,
    },
    panel: {
        paddingHorizontal: SPACING.l,
        paddingBottom: SPACING.l,
        gap: SPACING.m,
    },
    searchRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.s,
        borderRadius: BORDER_RADIUS_FULL,
        paddingHorizontal: 14,
        height: 42,
    },
    searchInput: {
        flex: 1,
        height: "100%",
        fontSize: 15,
        padding: 0,
    },
    chips: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: SPACING.s,
    },
    empty: {
        fontSize: 14,
        paddingVertical: SPACING.s,
        textAlign: "center",
    },
    footer: {
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        paddingHorizontal: SPACING.l,
        paddingVertical: 10,
        backgroundColor: "transparent",
    },
    clearButton: {
        paddingHorizontal: 22,
    },
    applyButton: {
        flex: 1,
    },
})
