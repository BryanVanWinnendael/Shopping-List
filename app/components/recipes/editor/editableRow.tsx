import { memo, ReactNode, useRef, useState } from "react"
import { Platform, StyleSheet, TextInput, TextInputInstance, View } from "react-native"
import Animated, {
    Easing,
    FadeIn,
    LinearTransition,
    SharedValue,
    useAnimatedStyle,
    withTiming,
} from "react-native-reanimated"
import { Gesture, GestureDetector } from "react-native-gesture-handler"
import { scheduleOnRN } from "react-native-worklets"
import { PressableScale } from "pressto"
import * as Haptics from "expo-haptics"
import { GripVertical, X } from "lucide-react-native"
import useThemes from "@/hooks/themes/useThemes"
import { BORDER_RADIUS_M, SPACING } from "@/lib/theme"

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1)
const SHIFT = { duration: 200, easing: EASE_OUT }
// Short enough to feel instant, long enough that a scroll started on the grip still scrolls.
const HOLD_TO_DRAG_MS = 120
const CONTROL_WIDTH = 32

export const ROW_LAYOUT = LinearTransition.duration(220).easing(EASE_OUT)
const ROW_ENTERING = FadeIn.duration(200)

const tick = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)

/** The drag in progress, shared by all rows of one list. `from` is -1 when nothing is dragged. */
export type RowDrag = {
    from: SharedValue<number>
    to: SharedValue<number>
    y: SharedValue<number>
    startY: SharedValue<number>
    lift: SharedValue<number>
    heights: SharedValue<Record<string, number>>
}

export type RowMetrics = {
    /** Height of a one-line row; the controls and the first text line centre in it. */
    rowHeight: number
    leadingSize: number
    lineHeight: number
}

export type RowActions = {
    registerInput: (id: string, input: TextInputInstance | null) => void
    changeText: (id: string, text: string) => void
    submit: (id: string) => void
    backspaceOnEmpty: (id: string) => void
    remove: (id: string) => void
    /** `settled` when the rows already sit in their new places on screen, after a drag. */
    move: (from: number, to: number, settled: boolean) => void
    grow: () => void
}

export type LeadingTools<T> = {
    /** Gets the row as it is now, so a photo that arrives late keeps what was typed meanwhile. */
    update: (change: (item: T) => T) => void
    /** Lifts the row over its neighbours, for a menu that opens out of it. */
    setRaised: (raised: boolean) => void
}

type Props<T> = {
    id: string
    ids: string[]
    index: number
    text: string
    noun: string
    placeholder: string
    metrics: RowMetrics
    drag: RowDrag
    actions: RowActions
    item: T
    updateItem: (id: string, change: (item: T) => T) => void
    renderLeading: (item: T, index: number, tools: LeadingTools<T>) => ReactNode
}

// memo() drops the type parameter; the cast puts it back.
export default memo(EditableRow) as typeof EditableRow

function EditableRow<T>({
    id,
    ids,
    index,
    text,
    noun,
    placeholder,
    metrics,
    drag,
    actions,
    item,
    updateItem,
    renderLeading,
}: Props<T>) {
    const { vars, appearance } = useThemes()
    const { rowHeight, leadingSize, lineHeight } = metrics
    const { from, to, y, startY, lift, heights } = drag
    const { move } = actions

    const focused = useRef(false)
    const [raised, setRaised] = useState(false)

    const name = `${noun} ${index + 1}`

    const pan = Gesture.Pan()
        .activateAfterLongPress(HOLD_TO_DRAG_MS)
        .onStart(() => {
            if (from.get() !== -1 && from.get() !== index) return

            if (from.get() === -1) {
                y.set(0)
                to.set(index)
                from.set(index)
            }
            // Catching a row that is still settling picks it up where it is.
            startY.set(y.get())
            lift.set(withTiming(1, SHIFT))
            scheduleOnRN(tick)
        })
        .onUpdate((event) => {
            if (from.get() !== index) return

            const sizes = heights.get()
            const moved = startY.get() + event.translationY

            // The row takes a neighbour's place once it covers half of it.
            let target = index
            let below = 0
            for (let i = index + 1; i < ids.length; i++) {
                const size = sizes[ids[i]] ?? 0
                if (moved > below + size / 2) target = i
                below += size
            }
            let above = 0
            for (let i = index - 1; i >= 0; i--) {
                const size = sizes[ids[i]] ?? 0
                if (-moved > above + size / 2) target = i
                above += size
            }

            y.set(Math.min(Math.max(moved, -above), below))

            if (target !== to.get()) {
                to.set(target)
                scheduleOnRN(tick)
            }
        })
        .onFinalize(() => {
            if (from.get() !== index) return

            const sizes = heights.get()
            const target = to.get()
            let slot = 0
            for (let i = index + 1; i <= target; i++) slot += sizes[ids[i]] ?? 0
            for (let i = index - 1; i >= target; i--) slot -= sizes[ids[i]] ?? 0

            lift.set(withTiming(0, SHIFT))
            y.set(
                withTiming(slot, SHIFT, (finished) => {
                    if (!finished) return
                    if (target === index) from.set(-1)
                    else scheduleOnRN(move, index, target, true)
                })
            )
        })

    const orderStyle = useAnimatedStyle(() => ({ zIndex: from.get() === index ? 20 : raised ? 10 : 0 }))

    const dragStyle = useAnimatedStyle(() => {
        const dragged = from.get()
        if (dragged === -1) return { transform: [{ translateY: 0 }, { scale: 1 }] }
        if (dragged === index) return { transform: [{ translateY: y.get() }, { scale: 1 + lift.get() * 0.02 }] }

        const size = heights.get()[ids[dragged]] ?? 0
        const target = to.get()
        const shift = index > dragged && index <= target ? -size : index < dragged && index >= target ? size : 0

        return { transform: [{ translateY: withTiming(shift, SHIFT) }, { scale: 1 }] }
    })

    const liftedStyle = useAnimatedStyle(() => ({ opacity: from.get() === index ? lift.get() : 0 }))

    const textPadding = (rowHeight - lineHeight) / 2

    return (
        <Animated.View
            layout={ROW_LAYOUT}
            entering={ROW_ENTERING}
            onLayout={({ nativeEvent }) => {
                const { height } = nativeEvent.layout
                heights.modify((sizes) => {
                    "worklet"
                    sizes[id] = height
                    return sizes
                })
            }}
            style={orderStyle}
        >
            <Animated.View style={dragStyle}>
                {index > 0 && (
                    <View
                        style={[
                            styles.divider,
                            { left: SPACING.l + leadingSize + SPACING.m, backgroundColor: vars.borderColor },
                        ]}
                    />
                )}

                <Animated.View
                    pointerEvents="none"
                    style={[styles.lifted, { backgroundColor: vars.surfaceColor }, vars.floatShadow, liftedStyle]}
                />

                <View style={[styles.row, { minHeight: rowHeight }]}>
                    <View style={[styles.leading, { width: leadingSize, height: rowHeight }]}>
                        {renderLeading(item, index, { update: (change) => updateItem(id, change), setRaised })}
                    </View>

                    <TextInput
                        ref={(input) => actions.registerInput(id, input)}
                        value={text}
                        onChangeText={(value) => actions.changeText(id, value)}
                        onKeyPress={({ nativeEvent }) => {
                            if (nativeEvent.key === "Backspace" && !text) actions.backspaceOnEmpty(id)
                        }}
                        onSubmitEditing={() => actions.submit(id)}
                        onFocus={() => {
                            focused.current = true
                        }}
                        onBlur={() => {
                            focused.current = false
                        }}
                        onContentSizeChange={() => {
                            if (focused.current) actions.grow()
                        }}
                        placeholder={placeholder}
                        placeholderTextColor={vars.secondaryTextColor}
                        selectionColor={vars.accentColor}
                        keyboardAppearance={appearance}
                        accessibilityLabel={name}
                        // Multiline so long text wraps and a pasted list keeps its line breaks;
                        // return still moves on to the next row.
                        multiline
                        submitBehavior="submit"
                        returnKeyType="next"
                        scrollEnabled={false}
                        textAlignVertical="top"
                        style={[
                            styles.input,
                            {
                                color: vars.textColor,
                                lineHeight,
                                minHeight: rowHeight,
                                paddingTop: textPadding,
                                paddingBottom: textPadding,
                            },
                        ]}
                    />

                    <PressableScale
                        onPress={() => actions.remove(id)}
                        accessibilityRole="button"
                        accessibilityLabel={`Remove ${name}`}
                        style={[styles.control, { height: rowHeight }]}
                    >
                        <X size={17} strokeWidth={2.2} color={vars.secondaryTextColor} />
                    </PressableScale>

                    {ids.length > 1 && (
                        <GestureDetector gesture={pan}>
                            <View
                                collapsable={false}
                                accessible
                                accessibilityRole="adjustable"
                                accessibilityLabel={`Reorder ${name}`}
                                accessibilityActions={[
                                    { name: "increment", label: "Move up" },
                                    { name: "decrement", label: "Move down" },
                                ]}
                                onAccessibilityAction={({ nativeEvent }) =>
                                    move(index, nativeEvent.actionName === "increment" ? index - 1 : index + 1, false)
                                }
                                style={[styles.control, { height: rowHeight }]}
                            >
                                <GripVertical size={18} strokeWidth={2.2} color={vars.secondaryTextColor} />
                            </View>
                        </GestureDetector>
                    )}
                </View>
            </Animated.View>
        </Animated.View>
    )
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        alignItems: "flex-start",
        paddingLeft: SPACING.l,
        paddingRight: SPACING.s,
    },
    // Above the text, so the photo menu can open over it.
    leading: {
        justifyContent: "center",
        zIndex: 1,
    },
    input: {
        flex: 1,
        marginLeft: SPACING.m,
        paddingHorizontal: 0,
        fontSize: 16,
        ...Platform.select({ android: { includeFontPadding: false } }),
    },
    control: {
        width: CONTROL_WIDTH,
        alignItems: "center",
        justifyContent: "center",
    },
    divider: {
        position: "absolute",
        top: 0,
        right: 0,
        height: StyleSheet.hairlineWidth,
    },
    lifted: {
        ...StyleSheet.absoluteFill,
        marginHorizontal: SPACING.xs,
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
    },
})
