import { useCallback, useRef, useState } from "react"
import { Alert, Keyboard, StyleSheet, View } from "react-native"
import ClearButton from "@/components/logs/clearButton"
import List from "@/components/logs/list"
import LogSheet from "@/components/logs/logSheet"
import { SearchBar } from "@/components/logs/searchBar"
import { BottomSheetRef } from "@/components/native/bottom-sheet/appBottomSheet"
import KeyboardDock from "@/components/native/keyboardDock"
import { useLogs } from "@/hooks/logs/useLogs"
import useThemes from "@/hooks/themes/useThemes"
import { LogEntry } from "@/lib/logView"

export default function Logs() {
    const { vars } = useThemes()
    const { states, actions } = useLogs()

    const sheetRef = useRef<BottomSheetRef>(null)
    const [opened, setOpened] = useState<LogEntry | null>(null)

    const open = useCallback((entry: LogEntry) => {
        Keyboard.dismiss()
        setOpened(entry)
        sheetRef.current?.expand()
    }, [])

    const confirmClear = () =>
        Alert.alert("Delete all logs?", "You can't undo this.", [
            { text: "Cancel", style: "cancel" },
            { text: "Delete", style: "destructive", onPress: () => void actions.deleteLogs() },
        ])

    return (
        <View style={[styles.container, { backgroundColor: vars.backgroundColor }]}>
            <List states={states} actions={actions} onOpen={open} />

            <KeyboardDock>
                <SearchBar value={states.query} updateQuery={actions.setQuery} />
                <ClearButton clearLogs={confirmClear} loading={states.deleting} />
            </KeyboardDock>

            <LogSheet sheetRef={sheetRef} entry={opened} />
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
})
