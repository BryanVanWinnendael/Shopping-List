import { StyleSheet } from "react-native"
import { PressableScale } from "pressto"
import Animated, { FadeIn, FadeOut } from "react-native-reanimated"
import { Timer as TimerIcon } from "lucide-react-native"
import { DisplayText } from "@/components/ui"
import { formatCountdown } from "@/features/cooking/durations"
import { useTimeLeft } from "@/features/cooking/useTimeLeft"
import { Timer, useTimersStore } from "@/features/cooking/useTimersStore"
import { BORDER_RADIUS_FULL, MOTION, SPACING } from "@/theme/tokens"
import useThemes from "@/theme/useThemes"

type Props = {
    recipe: string
    currentStep: number
    /** Goes to that step. */
    onPress: (step: number) => void
}

/** The timers of the other steps, so none is forgotten. */
export default function RunningTimers({ recipe, currentStep, onPress }: Props) {
    const timers = useTimersStore((state) => state.timers)
    const others = Object.values(timers)
        .filter((timer) => timer.recipe === recipe && timer.step !== currentStep)
        .sort((a, b) => a.endsAt - b.endsAt)

    if (!others.length) return null

    return (
        <Animated.View
            entering={FadeIn.duration(MOTION.enter)}
            exiting={FadeOut.duration(MOTION.press)}
            style={styles.row}
        >
            {others.map((timer) => (
                <TimerPill key={timer.id} timer={timer} onPress={() => onPress(timer.step)} />
            ))}
        </Animated.View>
    )
}

function TimerPill({ timer, onPress }: { timer: Timer; onPress: () => void }) {
    const { vars } = useThemes()
    const left = useTimeLeft(timer)
    const tint = left ? "mint" : "butter"
    const text = `Step ${timer.step + 1} · ${left ? formatCountdown(left) : "Time's up"}`

    return (
        <PressableScale
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={`${text}, go to this step`}
            style={[styles.pill, { backgroundColor: vars.tints[tint] }]}
        >
            <TimerIcon size={16} color={vars.dots[tint]} strokeWidth={2.4} />
            <DisplayText style={styles.text}>{text}</DisplayText>
        </PressableScale>
    )
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: SPACING.s,
        paddingTop: SPACING.s,
        paddingHorizontal: SPACING.xl,
    },
    pill: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        minHeight: 44,
        paddingHorizontal: SPACING.l,
        borderRadius: BORDER_RADIUS_FULL,
    },
    text: {
        fontSize: 15,
        fontWeight: "700",
        fontVariant: ["tabular-nums"],
    },
})
