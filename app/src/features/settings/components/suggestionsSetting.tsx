import { Lightbulb } from "lucide-react-native"
import CustomSwitch from "@/components/customSwitch"
import { SettingsRow } from "@/features/settings/components/row"
import { useSettingsStore } from "@/features/settings/useSettingsStore"

export default function SuggestionsSetting() {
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
