import { ScrollView, StyleSheet } from "react-native"
import { useSettingsStore } from "@/stores/useSettingsStore"
import FontSize from "@/components/settings/fontSize"
import ThemeSetting from "@/components/settings/theme"
import AColor from "@/components/settings/aColor"
import UserColors from "@/components/settings/userColors"
import ClearStorage from "@/components/settings/clearStorage"
import Update from "@/components/settings/update"
import Notifications from "@/components/settings/notifications/notifications"
import TestList from "@/components/settings/testList"
import Section from "@/components/settings/section"
import Suggestions from "@/components/settings/suggestions"
import AiModel from "@/components/settings/aiModel"
import useThemes from "@/hooks/themes/useThemes"
import useHeaderInset from "@/hooks/useHeaderInset"
import { ADMIN_USERS_ARRAY, HEADER_HEIGHT } from "@/lib/constants"

export default function Settings() {
    const { vars } = useThemes()
    const headerInset = useHeaderInset()
    const user = useSettingsStore((state) => state.user)

    const isAdmin = ADMIN_USERS_ARRAY.includes(user ?? "")

    return (
        <ScrollView
            style={[styles.container, { backgroundColor: vars.groupedBackgroundColor }]}
            contentContainerStyle={[styles.content, { paddingTop: headerInset }]}
            showsVerticalScrollIndicator={false}
        >
            <Section title="System">
                <Update />
                <Notifications />
            </Section>

            <Section title="Shopping list">
                <Suggestions />
            </Section>

            <Section title="Appearance">
                <ThemeSetting />
                <AColor />
                <UserColors />
                <FontSize />
            </Section>

            <Section title="Assistant">
                <AiModel />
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
        </ScrollView>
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
