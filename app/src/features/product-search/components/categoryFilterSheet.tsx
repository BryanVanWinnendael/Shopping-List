import { RefObject } from "react"
import { ScrollView, StyleSheet, Text, View } from "react-native"
import AppBottomSheet, { BottomSheetRef } from "@/components/bottom-sheet/appBottomSheet"
import { Chip, DisplayText, PillButton } from "@/components/ui"
import { CATEGORY_ORDER } from "@/features/categories/categoryOrder"
import { SPACING } from "@/theme/tokens"
import useThemes from "@/theme/useThemes"
import { Category } from "@/types/generated/models/category"

type Props = {
    sheetRef: RefObject<BottomSheetRef | null>
    selected: Category[]
    onChange: (categories: Category[]) => void
}

const SNAP_POINTS = ["40%", "55%"]

const sentenceCase = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

// The stores sell meat and fish as one category.
const FILTERS = CATEGORY_ORDER.filter((category) => category !== "remaining" && category !== "fish").map(
    (category) => ({ category, label: category === "meat" ? "Meat / fish" : sentenceCase(category) })
)

/** Every choice filters the products right away. */
export default function CategoryFilterSheet({ sheetRef, selected, onChange }: Props) {
    const { vars } = useThemes()

    const toggle = (category: Category) =>
        onChange(selected.includes(category) ? selected.filter((item) => item !== category) : [...selected, category])

    return (
        <AppBottomSheet ref={sheetRef} snapPoints={SNAP_POINTS}>
            <View style={styles.header}>
                <DisplayText style={styles.title}>Filter products</DisplayText>
                <Text style={[styles.count, { color: vars.secondaryTextColor }]}>
                    {selected.length ? `${selected.length} selected` : "All categories"}
                </Text>
            </View>

            <View style={styles.container}>
                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                >
                    <View style={styles.chips}>
                        {FILTERS.map(({ category, label }) => (
                            <Chip
                                key={category}
                                label={label}
                                active={selected.includes(category)}
                                onPress={() => toggle(category)}
                            />
                        ))}
                    </View>
                </ScrollView>

                <View style={styles.footer}>
                    <PillButton label="Clear" variant="ghost" onPress={() => onChange([])} style={styles.clearButton} />
                    <PillButton
                        label="Show results"
                        onPress={() => sheetRef.current?.close()}
                        style={styles.applyButton}
                    />
                </View>
            </View>
        </AppBottomSheet>
    )
}

const styles = StyleSheet.create({
    header: {
        paddingHorizontal: SPACING.l + 4,
        paddingTop: SPACING.xl,
        paddingBottom: SPACING.m,
    },
    title: {
        fontSize: 22,
        letterSpacing: -0.3,
    },
    count: {
        marginTop: 2,
        fontSize: 14,
    },
    container: {
        flex: 1,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: SPACING.l,
        paddingTop: SPACING.xs,
        paddingBottom: 74,
    },
    chips: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: SPACING.s,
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
        paddingVertical: SPACING.s,
        backgroundColor: "transparent",
    },
    clearButton: {
        paddingHorizontal: 22,
    },
    applyButton: {
        flex: 1,
    },
})
