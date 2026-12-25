import { StyleSheet, View } from "react-native"
import { Bell, BellRing } from "lucide-react-native"

import Accordion from "@/components/accordion"
import NotificationRow from "@/features/notifications/components/notificationRow"
import { useNotifications } from "@/features/notifications/useNotifications"
import CustomSwitch from "@/components/customSwitch"
import { RowDivider } from "@/components/ui"
import { ROW_DIVIDER_INSET, SettingsRow } from "@/features/settings/components/row"

export default function NotificationSettings() {
    const { states, actions } = useNotifications()

    return (
        <SettingsRow
            Icon={states.masterEnabled ? BellRing : Bell}
            tint="peach"
            title="Notifications"
            subtitle="Manage app notification preferences"
            right={
                <CustomSwitch
                    key={String(states.masterEnabled)}
                    value={states.masterEnabled}
                    onChange={actions.toggleMaster}
                />
            }
        >
            <Accordion expanded={states.masterEnabled} contentStyle={styles.accordionContent}>
                <View>
                    <RowDivider inset={ROW_DIVIDER_INSET} />
                    <NotificationRow
                        label="When something is added"
                        description="Get a notification whenever a new product is added."
                        value={states.subscribedNotifications.added}
                        onToggle={() => actions.toggle("added")}
                    />

                    <RowDivider inset={ROW_DIVIDER_INSET} />
                    <NotificationRow
                        label="When something is removed"
                        description="Get a notification whenever a product is removed."
                        value={states.subscribedNotifications.removed}
                        onToggle={() => actions.toggle("removed")}
                    />

                    <RowDivider inset={ROW_DIVIDER_INSET} />
                    <NotificationRow
                        label="Weekly reminders"
                        description="Reminders for products still in your list, and a note when weekly products are added."
                        value={states.subscribedNotifications.timed}
                        onToggle={() => actions.toggle("timed")}
                    />
                </View>
            </Accordion>
        </SettingsRow>
    )
}

const styles = StyleSheet.create({
    accordionContent: {
        paddingBottom: 0,
    },
})
