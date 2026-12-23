import { Lightbulb } from "lucide-react-native"
import CustomSwitch from "@/components/customSwitch"
import { SettingsRow } from "@/components/settings/row"
import { useSettingsStore } from "@/stores/useSettingsStore"

export default function Suggestions() {
    const enabled = useSettingsStore((state) => state.suggestionsEnabled)
    const setEnabled = useSettingsStore((state) => state.setSuggestionsEnabled)

    return (
        <SettingsRow
            Icon={Lightbulb}
            tint="butter"
            title="Suggestions"
            subtitle={
                enabled
                    ? "Learns what you add and when, and suggests it at the right time"
                    : "Off. Nothing is suggested or learned from what you add"
            }
            right={<CustomSwitch value={enabled} onChange={setEnabled} />}
        />
    )
}
