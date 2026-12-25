import { memo, ReactNode, useMemo } from "react"
import { ScrollView, StyleSheet, Text, View } from "react-native"
import StepTimer from "@/features/cooking/components/stepTimer"
import { findDurations } from "@/features/cooking/durations"
import { isDone, useTimersStore } from "@/features/cooking/useTimersStore"
import { DISPLAY_FONT, SPACING } from "@/theme/tokens"
import useThemes from "@/theme/useThemes"

type Props = {
    /** The title of the recipe. */
    recipe: string
    text: string
    step: number
    width: number
}

/** A long step gets smaller letters, so it still fits without much scrolling. */
const LONG_STEP = 220

export default memo(function StepPage({ recipe, text, step, width }: Props) {
    const { vars } = useThemes()
    const startTimer = useTimersStore((state) => state.startTimer)

    const durations = useMemo(() => findDurations(text), [text])
    const timers = durations.map(({ seconds }, index) => ({ id: `${recipe}/${step}/${index}`, recipe, step, seconds }))

    /** The step, with its times as something to tap. */
    const parts: ReactNode[] = []
    let end = 0
    durations.forEach((duration, index) => {
        const timer = timers[index]
        const start = () => {
            // Tapping it again shouldn't start a running timer over.
            const current = useTimersStore.getState().timers[timer.id]
            if (!current || isDone(current)) startTimer(timer)
        }

        parts.push(
            text.slice(end, duration.start),
            <Text
                key={index}
                onPress={start}
                suppressHighlighting
                style={[styles.duration, { color: vars.accentColor }]}
            >
                {text.slice(duration.start, duration.end)}
            </Text>
        )
        end = duration.end
    })
    parts.push(text.slice(end))

    return (
        <ScrollView style={{ width }} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <Text style={[styles.text, text.length > LONG_STEP && styles.longText, { color: vars.textColor }]}>
                {parts}
            </Text>

            {timers.length > 0 && (
                <View style={styles.timers}>
                    {timers.map((timer) => (
                        <StepTimer key={timer.id} timer={timer} />
                    ))}
                </View>
            )}
        </ScrollView>
    )
})

const styles = StyleSheet.create({
    content: {
        flexGrow: 1,
        paddingHorizontal: SPACING.xl,
        paddingVertical: SPACING.xxl,
    },
    text: {
        fontFamily: DISPLAY_FONT,
        fontSize: 30,
        lineHeight: 41,
        fontWeight: "600",
        letterSpacing: -0.3,
    },
    longText: {
        fontSize: 24,
        lineHeight: 34,
    },
    duration: {
        fontWeight: "800",
    },
    timers: {
        gap: SPACING.m,
        marginTop: SPACING.xxl,
    },
})
