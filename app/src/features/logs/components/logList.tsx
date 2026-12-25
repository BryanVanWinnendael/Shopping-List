import { useCallback, useMemo } from "react"
import { ActivityIndicator, FlatList, StyleSheet, View } from "react-native"
import LogListSkeleton from "@/features/logs/components/logListSkeleton"
import LogRow from "@/features/logs/components/logRow"
import { Filters, Overview } from "@/features/logs/components/logOverview"
import ListRefreshControl from "@/components/listRefreshControl"
import { DisplayText, EmptyState } from "@/components/ui"
import { useLogs } from "@/features/logs/hooks/useLogs"
import useThemes from "@/theme/useThemes"
import useHeaderInset from "@/hooks/useHeaderInset"
import { formatDay, LogEntry } from "@/features/logs/logView"
import { DOCK_BOTTOM, FAB_SIZE, SPACING } from "@/theme/tokens"

const NO_ITEMS: Item[] = []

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
    /** False while the screen slides in: only the placeholder shows then, to keep that smooth. */
    ready: boolean
    onOpen: (entry: LogEntry) => void
}

export default function LogList({ states, actions, ready, onOpen }: Props) {
    const { vars } = useThemes()
    const headerInset = useHeaderInset()
    const { entries, found, visible, loading, failed, refreshing, filter } = states
    const isInitialLoading = loading && !refreshing && entries.length === 0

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

    const empty =
        isInitialLoading || !ready ? undefined : entries.length ? (
            <EmptyState
                mood="sleepy"
                title="No logs match"
                body="Try another word or another filter."
                action="Show everything"
                onAction={showEverything}
                style={styles.empty}
            />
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
        <View style={styles.container}>
            <FlatList
                data={ready ? items : NO_ITEMS}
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
                    ready && entries.length ? (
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

            {(isInitialLoading || !ready) && <LogListSkeleton top={headerInset} />}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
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
