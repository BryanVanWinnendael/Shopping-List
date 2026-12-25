import { StyleSheet } from "react-native"
import { Sparkles } from "lucide-react-native"
import { useModalState } from "@/hooks/useModalState"
import { PillButton } from "@/components/ui"
import ReleaseNotes from "@/features/settings/components/releaseNotes"
import { RowPill, SettingsRow } from "@/features/settings/components/row"
import SettingsModal from "@/features/settings/components/settingsModal"

export default function Update() {
    const { visible: modalVisible, open: openModal, close: closeModal } = useModalState()

    return (
        <>
            <SettingsRow
                Icon={Sparkles}
                tint="sky"
                title="Release notes"
                subtitle="What's new in the app"
                right={<RowPill label="Read" onPress={openModal} accessibilityLabel="Read release notes" />}
            />

            <SettingsModal
                visible={modalVisible}
                onClose={closeModal}
                title="What's new"
                actions={<PillButton label="Done" onPress={closeModal} style={styles.flex1} />}
            >
                <ReleaseNotes />
            </SettingsModal>
        </>
    )
}

const styles = StyleSheet.create({
    flex1: {
        flex: 1,
    },
})
