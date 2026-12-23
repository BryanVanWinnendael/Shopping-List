import { useCallback, useMemo } from "react"
import { ActivityIndicator, FlatList, StyleSheet, View } from "react-native"
import LogRow from "@/components/logs/logRow"
import { Filters, Overview } from "@/components/logs/overview"
import ListRefreshControl from "@/components/native/listRefreshControl"
import { ProductRowSkeleton } from "@/components/native/skeleton"
import { DisplayText, EmptyState } from "@/components/ui"
import { useLogs } from "@/hooks/logs/useLogs"
import useThemes from "@/hooks/themes/useThemes"
import useHeaderInset from "@/hooks/useHeaderInset"
import { formatDay, LogEntry } from "@/lib/logView"
import { DOCK_BOTTOM, FAB_SIZE, SPACING } from "@/lib/theme"

const SKELETON_ROWS = [0, 1, 2, 3, 4, 5, 6]

type Item = { type: "day"; title: string } | { type: "entry"; entry: LogEntry; first: boolean; last: boolean }

/** Day titles between the rows; the rows of one day form one card. */
function toItems(entries: LogEntry[]) {
    const now = Date.now()
    const days = entries.map((entry) => formatDay(entry.time, now))

    return entries.flatMap((entry, index): Item[] => {
        const first = days[index] !== days[index - 1]
        const row: Item = { type: "entry", entry, first, last: days[index] !== days[index + 1] }
        return first ? [{ type: "day", title: days[index] }, row] : [row]
    })
}

const keyExtractor = (item: Item) => (item.type === "day" ? `day-${item.title}` : item.entry.id)

type Props = ReturnType<typeof useLogs> & {
    onOpen: (entry: LogEntry) => void
}

export default function List({ states, actions, onOpen }: Props) {
    const { vars } = useThemes()
    const headerInset = useHeaderInset()
    const { entries, found, visible, loading, failed, refreshing, filter } = states

    const items = useMemo(() => toItems(visible), [visible])

    const renderItem = useCallback(
        ({ item }: { item: Item }) =>
            item.type === "day" ? (
                <DisplayText style={styles.day}>{item.title}</DisplayText>
            ) : (
                <LogRow entry={item.entry} first={item.first} last={item.last} onPress={onOpen} />
            ),
        [onOpen]
    )

    const showEverything = () => {
        actions.setFilter("all")
        actions.setQuery("")
    }

    const empty = entries.length ? (
        <EmptyState
            mood="sleepy"
            title="No logs match"
            body="Try another word or another filter."
            action="Show everything"
            onAction={showEverything}
            style={styles.empty}
        />
    ) : loading ? (
        <View>
            {SKELETON_ROWS.map((index) => (
                <ProductRowSkeleton key={index} index={index} />
            ))}
        </View>
    ) : failed ? (
        <EmptyState
            mood="sad"
            title="Couldn't load the logs"
            body="Check that the server is running."
            action="Try again"
            onAction={() => void actions.refresh()}
        />
    ) : (
        <EmptyState mood="sleepy" title="No logs yet" body="Logs appear here as you use the app." />
    )

    return (
        <FlatList
            data={items}
            renderItem={renderItem}
            keyExtractor={keyExtractor}
            initialNumToRender={14}
            refreshControl={<ListRefreshControl refreshing={refreshing} onRefresh={actions.refresh} />}
            showsVerticalScrollIndicator={false}
            automaticallyAdjustKeyboardInsets
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={[styles.content, { paddingTop: headerInset }]}
            ListHeaderComponent={
                entries.length ? (
                    <View>
                        <Overview entries={entries} />
                        <Filters entries={found} filter={filter} onChange={actions.setFilter} />
                    </View>
                ) : undefined
            }
            ListEmptyComponent={empty}
            ListFooterComponent={
                loading && !refreshing && entries.length ? (
                    <ActivityIndicator color={vars.secondaryTextColor} style={styles.loader} />
                ) : undefined
            }
        />
    )
}

const styles = StyleSheet.create({
    content: {
        paddingHorizontal: SPACING.l,
        paddingBottom: DOCK_BOTTOM + FAB_SIZE + SPACING.xl,
    },
    day: {
        fontSize: 20,
        letterSpacing: -0.2,
        marginTop: SPACING.m,
        marginBottom: SPACING.s,
    },
    empty: {
        marginTop: SPACING.m,
    },
    loader: {
        marginTop: SPACING.l,
    },
})
