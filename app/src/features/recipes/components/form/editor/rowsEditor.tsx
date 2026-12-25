import { ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { Keyboard, StyleSheet, Text, TextInputInstance, View } from "react-native"
import Animated, { LayoutAnimationConfig, useSharedValue } from "react-native-reanimated"
import { PressableScale } from "pressto"
import { Plus } from "lucide-react-native"
import useThemes from "@/theme/useThemes"
import { FieldLabel } from "@/features/recipes/components/form/formParts"
import EditableRow, {
    LeadingTools,
    ROW_LAYOUT,
    RowActions,
    RowMetrics,
} from "@/features/recipes/components/form/editor/editableRow"
import { splitPastedLines } from "@/features/recipes/recipeRows"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_L, DISPLAY_FONT, SPACING } from "@/theme/tokens"

type Props<T> = {
    label: string
    /** One item in lower case, as in "Add step". */
    noun: string
    hint: string
    items: T[]
    onChange: (items: T[]) => void
    onRemove?: (item: T) => void
    getText: (item: T) => string
    withText: (item: T | null, text: string) => T
    isBlank: (item: T) => boolean
    getPlaceholder: (index: number) => string
    renderLeading: (item: T, index: number, tools: LeadingTools<T>) => ReactNode
    metrics: RowMetrics
    /** The row being typed in got taller. */
    onGrow: () => void
}

let lastId = 0
const createId = () => `row-${++lastId}`

const replaceAt = <V,>(list: V[], index: number, deleteCount: number, ...added: V[]) => [
    ...list.slice(0, index),
    ...added,
    ...list.slice(index + deleteCount),
]

const moveItem = <V,>(list: V[], from: number, to: number) => replaceAt(replaceAt(list, from, 1), to, 0, list[from])

/**
 * A list you type straight into, grouped in one card: return adds the next row,
 * backspace on an empty row removes it, a pasted list becomes one row per line,
 * and the grip drags a row to another place.
 */
export default function RowsEditor<T>(props: Props<T>) {
    const { label, noun, hint, items, metrics } = props
    const { vars } = useThemes()

    // The saved data has no ids, so the rows get their own: text, focus and photos
    // then stay with their row when others are added, removed or moved.
    const [storedIds, setStoredIds] = useState<string[]>(() => items.map(createId))
    // Bumped after a drag, see `move`.
    const [generation, setGeneration] = useState(0)

    // The form replaced the items itself (reset, or another recipe).
    let ids = storedIds
    if (ids.length !== items.length) {
        ids = items.map((_, i) => storedIds[i] ?? createId())
        setStoredIds(ids)
    }

    const inputs = useRef(new Map<string, TextInputInstance>())
    const pendingFocus = useRef<string | null>(null)

    const latest = useRef({ ...props, ids })
    useLayoutEffect(() => {
        latest.current = { ...props, ids }
    })

    // A new row can only take focus once it is on screen.
    useEffect(() => {
        if (!pendingFocus.current) return

        const input = inputs.current.get(pendingFocus.current)
        if (!input) return

        pendingFocus.current = null
        input.focus()
    })

    const commit = useCallback((nextItems: T[], nextIds: string[]) => {
        const { onChange } = latest.current
        latest.current = { ...latest.current, items: nextItems, ids: nextIds }
        setStoredIds(nextIds)
        onChange(nextItems)
    }, [])

    const insertAt = useCallback(
        (index: number) => {
            const { items, ids, isBlank, withText } = latest.current

            // Reuse an empty row instead of stacking up more of them.
            if (index < items.length && isBlank(items[index])) {
                inputs.current.get(ids[index])?.focus()
                return
            }

            const id = createId()
            pendingFocus.current = id
            commit(replaceAt(items, index, 0, withText(null, "")), replaceAt(ids, index, 0, id))
        },
        [commit]
    )

    const updateItem = useCallback(
        (id: string, change: (item: T) => T) => {
            const { items, ids } = latest.current
            const index = ids.indexOf(id)
            if (index !== -1) commit(replaceAt(items, index, 1, change(items[index])), ids)
        },
        [commit]
    )

    const actions = useMemo<RowActions>(
        () => ({
            registerInput: (id, input) => {
                if (input) inputs.current.set(id, input)
                else inputs.current.delete(id)
            },
            changeText: (id, text) => {
                const { items, ids, getText, withText } = latest.current
                const index = ids.indexOf(id)
                if (index === -1) return

                // Return never types a line break, so a new one means a list was pasted.
                // Older steps can hold line breaks of their own; those are left alone.
                const isPastedList = text.includes("\n") && !getText(items[index]).includes("\n")
                if (!isPastedList) {
                    commit(replaceAt(items, index, 1, withText(items[index], text)), ids)
                    return
                }

                const [first = "", ...rest] = splitPastedLines(text)
                const newIds = rest.map(createId)
                if (newIds.length > 0) pendingFocus.current = newIds[newIds.length - 1]

                commit(
                    replaceAt(
                        items,
                        index,
                        1,
                        withText(items[index], first),
                        ...rest.map((line) => withText(null, line))
                    ),
                    replaceAt(ids, index + 1, 0, ...newIds)
                )
            },
            submit: (id) => {
                const { items, ids, isBlank } = latest.current
                const index = ids.indexOf(id)
                if (index === -1) return

                // Return on an empty row means the list is done.
                if (isBlank(items[index])) Keyboard.dismiss()
                else insertAt(index + 1)
            },
            backspaceOnEmpty: (id) => {
                const { items, ids, isBlank } = latest.current
                const index = ids.indexOf(id)
                if (index === -1 || !isBlank(items[index])) return

                // Focus moves first, so the keyboard stays up.
                const neighbour = ids[index - 1] ?? ids[index + 1]
                if (neighbour) inputs.current.get(neighbour)?.focus()
                commit(replaceAt(items, index, 1), replaceAt(ids, index, 1))
            },
            remove: (id) => {
                const { items, ids, onRemove } = latest.current
                const index = ids.indexOf(id)
                if (index === -1) return

                onRemove?.(items[index])
                commit(replaceAt(items, index, 1), replaceAt(ids, index, 1))
            },
            move: (from, to, settled) => {
                const { items, ids } = latest.current
                if (from >= items.length || to < 0 || to >= items.length) return

                if (settled) {
                    // The rows are already drawn in their new places by transforms. Mounting them
                    // afresh swaps those for the real layout in one frame, without a flicker.
                    Keyboard.dismiss()
                    setGeneration((current) => current + 1)
                }

                commit(moveItem(items, from, to), moveItem(ids, from, to))
            },
            grow: () => latest.current.onGrow(),
        }),
        [commit, insertAt]
    )

    return (
        <Animated.View layout={ROW_LAYOUT} style={styles.section}>
            <View style={styles.header}>
                <FieldLabel label={label} />
                {items.length > 0 && (
                    <Text style={[styles.count, { color: vars.secondaryTextColor }]}>{items.length}</Text>
                )}
            </View>

            <Animated.View
                layout={ROW_LAYOUT}
                style={[styles.card, { backgroundColor: vars.surfaceColor }, vars.cardShadow]}
            >
                <Rows key={generation} {...props} ids={ids} actions={actions} updateItem={updateItem} />

                <Animated.View layout={ROW_LAYOUT}>
                    <PressableScale
                        onPress={() => {
                            const { items, isBlank } = latest.current
                            const last = items.length - 1
                            insertAt(last >= 0 && isBlank(items[last]) ? last : items.length)
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={`Add ${noun}`}
                        style={[styles.addRow, { minHeight: metrics.rowHeight }]}
                    >
                        <View style={[styles.addLeading, { width: metrics.leadingSize }]}>
                            <View style={[styles.addIcon, { backgroundColor: vars.accentSoftColor }]}>
                                <Plus size={16} strokeWidth={2.8} color={vars.accentColor} />
                            </View>
                        </View>

                        <Text style={[styles.addText, { color: vars.accentColor }]}>{`Add ${noun}`}</Text>
                    </PressableScale>
                </Animated.View>
            </Animated.View>

            {items.length === 0 && <Text style={[styles.hint, { color: vars.secondaryTextColor }]}>{hint}</Text>}
        </Animated.View>
    )
}

type RowsProps<T> = Props<T> & {
    ids: string[]
    actions: RowActions
    updateItem: (id: string, change: (item: T) => T) => void
}

/** Holds the drag state, so a fresh mount after a drag starts from zero. */
function Rows<T>({
    items,
    ids,
    noun,
    metrics,
    actions,
    updateItem,
    getText,
    getPlaceholder,
    renderLeading,
}: RowsProps<T>) {
    const from = useSharedValue(-1)
    const to = useSharedValue(-1)
    const y = useSharedValue(0)
    const startY = useSharedValue(0)
    const lift = useSharedValue(0)
    const heights = useSharedValue<Record<string, number>>({})
    const drag = useMemo(() => ({ from, to, y, startY, lift, heights }), [from, to, y, startY, lift, heights])

    return (
        <LayoutAnimationConfig skipEntering>
            {ids.map((id, index) => (
                <EditableRow
                    key={id}
                    id={id}
                    ids={ids}
                    index={index}
                    text={getText(items[index])}
                    noun={noun}
                    placeholder={getPlaceholder(index)}
                    metrics={metrics}
                    drag={drag}
                    actions={actions}
                    item={items[index]}
                    renderLeading={renderLeading}
                    updateItem={updateItem}
                />
            ))}
        </LayoutAnimationConfig>
    )
}

const styles = StyleSheet.create({
    section: {
        marginBottom: SPACING.xl,
    },
    header: {
        flexDirection: "row",
        justifyContent: "space-between",
    },
    count: {
        fontFamily: DISPLAY_FONT,
        fontSize: 15,
        fontWeight: "600",
    },
    card: {
        borderRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
        paddingVertical: SPACING.xs,
    },
    addRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        paddingHorizontal: SPACING.l,
    },
    addLeading: {
        alignItems: "center",
    },
    addIcon: {
        width: 28,
        height: 28,
        borderRadius: BORDER_RADIUS_FULL,
        alignItems: "center",
        justifyContent: "center",
    },
    addText: {
        fontFamily: DISPLAY_FONT,
        fontSize: 16,
        fontWeight: "700",
    },
    hint: {
        fontSize: 13,
        marginTop: SPACING.s,
    },
})
