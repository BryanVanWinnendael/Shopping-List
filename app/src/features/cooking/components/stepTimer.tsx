import { StyleSheet, View } from "react-native"
import { PressableScale } from "pressto"
import { Play, Plus, Timer as TimerIcon, X } from "lucide-react-native"
import { DisplayText, RoundButton, TintBadge } from "@/components/ui"
import { formatCountdown, formatDuration } from "@/features/cooking/durations"
import { useTimeLeft } from "@/features/cooking/useTimeLeft"
import { Timer, useTimersStore } from "@/features/cooking/useTimersStore"
import { BORDER_RADIUS_L, SPACING } from "@/theme/tokens"
import useThemes from "@/theme/useThemes"

const MORE_SECONDS = 60

/** One of the times in a step: a tap starts it. */
export default function StepTimer({ timer }: { timer: Omit<Timer, "endsAt"> }) {
    const { vars } = useThemes()
    const running = useTimersStore((state) => state.timers[timer.id])
    const startTimer = useTimersStore((state) => state.startTimer)

    if (running) return <RunningTimer timer={running} />

    const label = formatDuration(timer.seconds)
    return (
        <PressableScale
            onPress={() => startTimer(timer)}
            accessibilityRole="button"
            accessibilityLabel={`Start a timer of ${label}`}
            style={[styles.card, { backgroundColor: vars.surfaceColor }, vars.cardShadow]}
        >
            <TintBadge Icon={TimerIcon} tint="mint" size={44} />
            <DisplayText style={styles.label}>{label}</DisplayText>
            <Play size={22} color={vars.accentColor} fill={vars.accentColor} />
        </PressableScale>
    )
}

function RunningTimer({ timer }: { timer: Timer }) {
    const { vars } = useThemes()
    const { startTimer, stopTimer } = useTimersStore.getState()
    const left = useTimeLeft(timer)

    return (
        <View style={[styles.card, { backgroundColor: left ? vars.tints.mint : vars.tints.butter }]}>
            <View accessible accessibilityRole="timer" style={styles.time}>
                <DisplayText style={left ? styles.countdown : styles.label}>
                    {left ? formatCountdown(left) : "Time's up"}
                </DisplayText>
            </View>

            {!left && (
                <RoundButton
                    Icon={Plus}
                    label="One more minute"
                    onPress={() => startTimer({ ...timer, seconds: MORE_SECONDS })}
                />
            )}
            <RoundButton
                Icon={X}
                label={left ? "Stop the timer" : "Close the timer"}
                onPress={() => stopTimer(timer.id)}
            />
        </View>
    )
}

const styles = StyleSheet.create({
    card: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        minHeight: 76,
        paddingVertical: SPACING.m,
        paddingHorizontal: SPACING.l,
        borderRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
    },
    label: {
        flex: 1,
        fontSize: 22,
        fontWeight: "700",
    },
    time: {
        flex: 1,
        flexDirection: "row",
    },
    countdown: {
        fontSize: 34,
        fontWeight: "800",
        // The numbers stay in place while they change.
        fontVariant: ["tabular-nums"],
    },
})
