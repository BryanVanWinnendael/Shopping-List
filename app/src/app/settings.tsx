import { ScrollView, StyleSheet, View } from "react-native"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import FontSizeSetting from "@/features/settings/components/fontSizeSetting"
import ThemeSetting from "@/features/settings/components/themeSetting"
import AccentColorSetting from "@/features/settings/components/accentColorSetting"
import UserColorsSetting from "@/features/settings/components/userColorsSetting"
import ClearStorage from "@/features/settings/components/clearStorage"
import Update from "@/features/settings/components/update"
import NotificationSettings from "@/features/notifications/components/notificationSettings"
import TestList from "@/features/settings/components/testList"
import Section from "@/features/settings/components/section"
import SettingsSkeleton from "@/features/settings/components/settingsSkeleton"
import SuggestionsSetting from "@/features/settings/components/suggestionsSetting"
import AssistantSetting from "@/features/settings/components/assistantSetting"
import { useDrawerSettled } from "@/hooks/useDrawerSettled"
import useThemes from "@/theme/useThemes"
import useHeaderInset from "@/hooks/useHeaderInset"
import { isAdminUser } from "@/lib/constants"
import { HEADER_HEIGHT } from "@/theme/tokens"

export default function Settings() {
    const { vars } = useThemes()
    const settled = useDrawerSettled()
    const headerInset = useHeaderInset()
    const user = useSettingsStore((state) => state.user)

    const isAdmin = isAdminUser(user)

    return (
        <View style={[styles.container, { backgroundColor: vars.groupedBackgroundColor }]}>
            <ScrollView
                style={styles.container}
                contentContainerStyle={[styles.content, { paddingTop: headerInset }]}
                showsVerticalScrollIndicator={false}
            >
                {settled && (
                    <>
                        <Section title="System">
                            <Update />
                            <NotificationSettings />
                        </Section>

                        <Section title="Shopping list">
                            <SuggestionsSetting />
                        </Section>

                        <Section title="Appearance">
                            <ThemeSetting />
                            <AccentColorSetting />
                            <UserColorsSetting />
                            <FontSizeSetting />
                        </Section>

                        <Section title="Assistant">
                            <AssistantSetting />
                        </Section>

                        {isAdmin && (
                            <Section title="Admin">
                                <ClearStorage />
                            </Section>
                        )}

                        {isAdmin && __DEV__ && (
                            <Section title="Developer">
                                <TestList />
                            </Section>
                        )}
                    </>
                )}
            </ScrollView>

            {!settled && <SettingsSkeleton top={headerInset} />}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        paddingBottom: HEADER_HEIGHT,
    },
})
