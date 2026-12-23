import { useCallback } from "react"
import { ActivityIndicator, FlatList, StyleSheet } from "react-native"
import Log from "@/components/logs/log"
import ListRefreshControl from "@/components/native/listRefreshControl"
import { ProductRowSkeleton } from "@/components/native/skeleton"
import { EmptyState } from "@/components/ui"
import useThemes from "@/hooks/themes/useThemes"
import useHeaderInset from "@/hooks/useHeaderInset"
import { Trace } from "@/types/generated/models/trace"
import { SPACING } from "@/lib/theme"

type Props = {
    traces: Trace[]
    loading: boolean
    refreshing: boolean
    onRefresh: () => void
    onEndReached: () => void
}

const SKELETON_ROWS = Array.from({ length: 7 }, (_, index) => index)

function SkeletonRows() {
    return (
        <>
            {SKELETON_ROWS.map((index) => (
                <ProductRowSkeleton key={`skeleton-${index}`} index={index} />
            ))}
        </>
    )
}

const keyExtractor = (item: Trace) => item.traceId

export default function List({ traces, loading, onEndReached, refreshing, onRefresh }: Props) {
    const { vars } = useThemes()
    const headerInset = useHeaderInset(SPACING.s)
    const renderItem = useCallback(({ item }: { item: Trace }) => <Log trace={item} />, [])
    const isInitialLoading = loading && traces.length === 0

    return (
        <FlatList
            data={traces}
            renderItem={renderItem}
            keyExtractor={keyExtractor}
            onEndReached={onEndReached}
            onEndReachedThreshold={0.5}
            refreshControl={<ListRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            showsVerticalScrollIndicator={false}
            automaticallyAdjustKeyboardInsets
            contentContainerStyle={[styles.content, { paddingTop: headerInset }]}
            ListEmptyComponent={
                isInitialLoading ? (
                    <SkeletonRows />
                ) : (
                    <EmptyState
                        mood="sleepy"
                        title="No logs yet"
                        body="Logs appear here as you use the app."
                        style={styles.empty}
                    />
                )
            }
            ListFooterComponent={
                loading && !isInitialLoading ? (
                    <ActivityIndicator color={vars.secondaryTextColor} style={styles.loader} />
                ) : undefined
            }
        />
    )
}

const styles = StyleSheet.create({
    content: {
        paddingBottom: 90,
    },
    loader: {
        marginTop: 10,
    },
    empty: {
        marginTop: SPACING.s,
    },
})
