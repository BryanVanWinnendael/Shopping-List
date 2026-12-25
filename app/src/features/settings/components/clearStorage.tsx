import { StyleSheet } from "react-native"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { HardDrive } from "lucide-react-native"
import { PillButton } from "@/components/ui"
import { SettingsRow } from "@/features/settings/components/row"

export default function ClearStorage() {
    const handleClearStorage = async () => {
        await AsyncStorage.clear()
    }

    return (
        <SettingsRow
            Icon={HardDrive}
            tint="peach"
            title="Clear storage"
            subtitle="Wipes everything saved on this device"
            right={<PillButton label="Clear" variant="danger" onPress={handleClearStorage} style={styles.button} />}
        />
    )
}

const styles = StyleSheet.create({
    button: {
        minHeight: 38,
        paddingHorizontal: 18,
    },
})
