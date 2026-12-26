import { useCallback, useMemo, useState } from "react"
import { ActivityIndicator, FlatList, StyleSheet, View } from "react-native"
import LogListSkeleton from "@/features/logs/components/logListSkeleton"
import LogRow from "@/features/logs/components/logRow"
import SessionRow from "@/features/logs/components/sessionRow"
import { Filters, Overview, Users } from "@/features/logs/components/logOverview"
import ListRefreshControl from "@/components/listRefreshControl"
import LoadError from "@/components/loadError"
import { DisplayText, EmptyState } from "@/components/ui"
import { useLogs } from "@/features/logs/hooks/useLogs"
import useThemes from "@/theme/useThemes"
import useHeaderInset from "@/hooks/useHeaderInset"
import { groupBySession, LogSession } from "@/features/logs/logSessions"
import { formatDay, LogEntry } from "@/features/logs/logView"
import { DOCK_BOTTOM, FAB_SIZE, SPACING } from "@/theme/tokens"

const NO_ITEMS: Item[] = []

type Item =
    | { type: "day"; title: string }
    | { type: "session"; session: LogSession; open: boolean }
    | { type: "entry"; entry: LogEntry; first: boolean; last: boolean }

/** Day titles between the rows; the rows of one day form one card. */
function toDays(entries: LogEntry[]) {
    const now = Date.now()
    const days = entries.map((entry) => formatDay(entry.time, now))

    return entries.flatMap((entry, index): Item[] => {
        const first = days[index] !== days[index - 1]
        const row: Item = { type: "entry", entry, first, last: days[index] !== days[index + 1] }
        return first ? [{ type: "day", title: days[index] }, row] : [row]
    })
}

/** The sessions of one user. An open one forms a card with its rows. */
const toSessions = (entries: LogEntry[], isOpen: (id: string) => boolean) =>
    groupBySession(entries).flatMap((session): Item[] => {
        const open = isOpen(session.id)
        const rows = open ? session.entries : []
        return [
            { type: "session", session, open },
            ...rows.map(
                (entry, index): Item => ({
                    type: "entry",
                    entry,
                    first: false,
                    last: index === rows.length - 1,
                })
            ),
        ]
    })

const keyExtractor = (item: Item) => {
    if (item.type === "day") return `day-${item.title}`
    return item.type === "session" ? `session-${item.session.id}` : item.entry.id
}

type Props = ReturnType<typeof useLogs> & {
    /** False while the screen slides in: only the placeholder shows then, to keep that smooth. */
    ready: boolean
    onOpen: (entry: LogEntry) => void
}

export default function LogList({ states, actions, ready, onOpen }: Props) {
    const { vars } = useThemes()
    const headerInset = useHeaderInset()
    const { entries, users, user, ofUser, found, visible, loading, error, refreshing, filter } = states
    const isInitialLoading = loading && !refreshing && entries.length === 0

    // Sessions start closed, but what a search or filter finds is shown at once. A tap turns that around.
    const isNarrowed = filter !== "all" || visible.length < ofUser.length
    const [opened, setOpened] = useState<string[]>([])
    const [closed, setClosed] = useState<string[]>([])
    const items = useMemo(
        () =>
            user === null
                ? toDays(visible)
                : toSessions(visible, (id) => (isNarrowed ? !closed.includes(id) : opened.includes(id))),
        [visible, user, isNarrowed, opened, closed]
    )

    const toggle = useCallback(
        (id: string) =>
            (isNarrowed ? setClosed : setOpened)((ids) =>
                ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]
            ),
        [isNarrowed]
    )

    const renderItem = useCallback(
        ({ item }: { item: Item }) => {
            if (item.type === "day") return <DisplayText style={styles.day}>{item.title}</DisplayText>
            if (item.type === "session") return <SessionRow session={item.session} open={item.open} onPress={toggle} />
            return (
                <LogRow
                    entry={item.entry}
                    first={item.first}
                    last={item.last}
                    showUser={user === null}
                    onPress={onOpen}
                />
            )
        },
        [onOpen, toggle, user]
    )

    const showEverything = () => {
        actions.setUser(null)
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
        ) : error ? (
            <LoadError title="Couldn't load the logs" error={error} onRetry={actions.refresh} />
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
                            <Overview entries={ofUser.length ? ofUser : entries} />
                            {users.length ? <Users users={users} user={user} onChange={actions.setUser} /> : null}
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
