import { useCallback, useState } from "react"
import { Alert, Keyboard, StyleSheet, View } from "react-native"
import { Trash2 } from "lucide-react-native"
import FloatingButton from "@/components/floatingButton"
import SearchBar from "@/components/searchBar"
import LogList from "@/features/logs/components/logList"
import LogSheet from "@/features/logs/components/logSheet"
import { useBottomSheet } from "@/components/bottom-sheet/useBottomSheet"
import { BAR_PADDING_H } from "@/theme/tokens"
import KeyboardDock from "@/components/keyboardDock"
import { useLogs } from "@/features/logs/hooks/useLogs"
import { useDrawerSettled } from "@/hooks/useDrawerSettled"
import useThemes from "@/theme/useThemes"
import { LogEntry } from "@/features/logs/logView"

export default function Logs() {
    const { vars } = useThemes()
    const settled = useDrawerSettled()
    const { states, actions } = useLogs()

    const sheet = useBottomSheet()
    const [opened, setOpened] = useState<LogEntry | null>(null)

    const open = useCallback(
        (entry: LogEntry) => {
            Keyboard.dismiss()
            setOpened(entry)
            sheet.open()
        },
        [sheet]
    )

    const confirmClear = () =>
        Alert.alert("Delete all logs?", "You can't undo this.", [
            { text: "Cancel", style: "cancel" },
            { text: "Delete", style: "destructive", onPress: () => void actions.deleteLogs() },
        ])

    return (
        <View style={[styles.container, { backgroundColor: vars.backgroundColor }]}>
            <LogList states={states} actions={actions} ready={settled} onOpen={open} />

            <KeyboardDock>
                <SearchBar
                    value={states.query}
                    onChange={actions.setQuery}
                    placeholder="Search logs"
                    clearSize={24}
                    paddingRight={BAR_PADDING_H}
                />
                <FloatingButton
                    Icon={Trash2}
                    label="Clear logs"
                    tone="danger"
                    onPress={confirmClear}
                    loading={states.deleting}
                />
            </KeyboardDock>

            <LogSheet sheetRef={sheet.sheetRef} entry={opened} />
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
})
