import { ReactNode, useRef } from "react"
import { LayoutChangeEvent, ScrollView, type ScrollViewInstance, StyleSheet, Text, View } from "react-native"
import { SHEET_INSET } from "@/features/recipes/components/filter/filterSheet"
import Option from "@/features/recipes/components/filter/option"
import { SPACING } from "@/theme/tokens"

export type FilterOption = {
    value: string
    label: string
    flag?: string
    leading?: ReactNode
}

type Props = {
    options: FilterOption[]
    selected: string[]
    onToggle: (value: string) => void
    /** Long lists stack in rows that swipe together. */
    rows?: number
    shape?: "pill" | "tile"
}

/** Choices to swipe through, opened at the first picked one. */
export default function OptionRows({ options, selected, onToggle, rows = 1, shape }: Props) {
    const scrollRef = useRef<ScrollViewInstance>(null)
    // Left edge of the first picked option; null once the user picks by hand.
    const firstPicked = useRef<number | null>(Infinity)

    const reveal = (event: LayoutChangeEvent) => {
        const { x } = event.nativeEvent.layout
        if (firstPicked.current === null || x >= firstPicked.current) return
        firstPicked.current = x
        requestAnimationFrame(() => scrollRef.current?.scrollTo({ x, animated: false }))
    }

    return (
        <ScrollView
            ref={scrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.scroll}
            contentContainerStyle={styles.content}
        >
            {Array.from({ length: rows }, (_, row) => (
                <View key={row} style={styles.row}>
                    {options
                        .filter((_option, index) => index % rows === row)
                        .map(({ value, label, flag, leading }) => {
                            const active = selected.includes(value)

                            return (
                                <Option
                                    key={value}
                                    label={label}
                                    shape={shape}
                                    active={active}
                                    leading={flag ? <Text style={styles.flag}>{flag}</Text> : leading}
                                    onPress={() => {
                                        firstPicked.current = null
                                        onToggle(value)
                                    }}
                                    onLayout={active ? reveal : undefined}
                                    style={shape === "tile" && styles.tile}
                                />
                            )
                        })}
                </View>
            ))}
        </ScrollView>
    )
}

const styles = StyleSheet.create({
    // The vertical padding is room for the shadows, which a scroll view would cut off.
    scroll: {
        marginHorizontal: -SHEET_INSET,
        marginVertical: -SPACING.m,
    },
    content: {
        flexDirection: "column",
        gap: SPACING.s,
        paddingHorizontal: SHEET_INSET,
        paddingVertical: SPACING.m,
    },
    row: {
        flexDirection: "row",
        gap: SPACING.s,
    },
    tile: {
        width: 86,
    },
    flag: {
        fontSize: 18,
    },
})
