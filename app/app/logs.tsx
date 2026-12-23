import { StyleSheet, View } from "react-native"
import List from "@/components/logs/list"
import ClearButton from "@/components/logs/clearButton"

import { useLogs } from "@/hooks/logs/useLogs"
import KeyboardDock from "@/components/native/keyboardDock"
import useThemes from "@/hooks/themes/useThemes"
import { SearchBar } from "@/components/logs/searchBar"

export default function Logs() {
    const { vars } = useThemes()

    const { actions, states } = useLogs()

    return (
        <View style={[styles.container, { backgroundColor: vars.backgroundColor }]}>
            <List
                traces={states.traces}
                loading={states.loading}
                refreshing={states.refreshing}
                onRefresh={actions.refresh}
                onEndReached={actions.getNextPage}
            />

            <KeyboardDock>
                <SearchBar value={states.query} updateQuery={actions.updateQuery} />
                <ClearButton clearLogs={actions.deleteLogs} loading={states.loadingDelete} />
            </KeyboardDock>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        width: "100%",
        paddingHorizontal: 16,
    },
})
