import { ScrollView, StyleSheet, View } from "react-native"
import { useState } from "react"

import { Chip, PillButton } from "@/components/ui"
import { CATEGORY_ORDER } from "@/lib/constants"
import { SPACING } from "@/lib/theme"
import { Category } from "@/types/generated/models/category"

type Props = {
    selected: Category[]
    onApply: (categories: Category[]) => void
    onClose: () => void
}

type FilterCategory = {
    label: string
    value: Category
}

const sentenceCase = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

const FILTER_CATEGORIES: FilterCategory[] = CATEGORY_ORDER.filter((c) => c !== "remaining" && c !== "fish").map((c) =>
    c === "meat" ? { label: "Meat / fish", value: "meat" } : { label: sentenceCase(c), value: c }
)

export default function Filter({ selected, onApply, onClose }: Props) {
    const [localSelected, setLocalSelected] = useState<Category[]>(selected)

    const toggleCategory = (category: Category) => {
        setLocalSelected((prev) => {
            const newSelected = prev.includes(category) ? prev.filter((c) => c !== category) : [...prev, category]

            onApply(newSelected)

            return newSelected
        })
    }

    const clearAll = () => {
        setLocalSelected([])
        onApply([])
    }

    return (
        <View style={styles.container}>
            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.chipsWrap}>
                    {FILTER_CATEGORIES.map(({ label, value }) => (
                        <Chip
                            key={value}
                            label={label}
                            active={localSelected.includes(value)}
                            onPress={() => toggleCategory(value)}
                        />
                    ))}
                </View>
            </ScrollView>

            <View style={styles.footer}>
                <PillButton label="Clear" variant="ghost" onPress={clearAll} style={styles.clearButton} />

                <PillButton label="Show results" onPress={onClose} style={styles.applyButton} />
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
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
    chipsWrap: {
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
