import { StyleSheet, Text, View } from "react-native"
import { Bell, BellRing } from "lucide-react-native"

import Accordion from "@/components/accordion"
import SettingRow from "@/components/settings/notifications/settingsRow"
import { useNotifications } from "@/hooks/notifications/useNotifications"
import CustomSwitch from "@/components/customSwitch"
import useThemes from "@/hooks/themes/useThemes"

export default function Notifications() {
    const { vars, theme } = useThemes()
    const { states, actions } = useNotifications()

    return (
        <View
            style={[
                styles.container,
                {
                    backgroundColor: vars.groupedCellColor,
                },
            ]}
        >
            <View style={styles.header}>
                <View style={styles.titleContainer}>
                    <View style={[styles.iconWrapper, { backgroundColor: vars.accentColor }]}>
                        {states.masterEnabled ? (
                            <BellRing size={18} strokeWidth={2} color="#FFFFFF" />
                        ) : (
                            <Bell size={18} strokeWidth={2} color="#FFFFFF" />
                        )}
                    </View>

                    <View style={styles.textContainer}>
                        <Text
                            style={[
                                styles.title,
                                {
                                    color: vars.textColor,
                                },
                            ]}
                        >
                            Notifications
                        </Text>

                        <Text
                            style={[
                                styles.subtitle,
                                {
                                    color: vars.secondaryTextColor,
                                },
                            ]}
                        >
                            Manage app notification preferences
                        </Text>
                    </View>
                </View>

                <CustomSwitch
                    key={String(states.masterEnabled)}
                    value={states.masterEnabled}
                    onChange={actions.toggleMaster}
                />
            </View>

            <Accordion expanded={states.masterEnabled} style={styles.accordion}>
                <View style={styles.settingsList}>
                    <SettingRow
                        label="Notify on Added"
                        description="Receive a notification whenever a new product is added."
                        value={states.subscribedNotifications.added}
                        onToggle={() => actions.toggle("added")}
                    />

                    <SettingRow
                        label="Notify on Removed"
                        description="Receive a notification whenever a product is removed."
                        value={states.subscribedNotifications.removed}
                        onToggle={() => actions.toggle("removed")}
                    />

                    <SettingRow
                        label="Notify Weekly"
                        description="Receive reminders for products still in your list and notifications when weekly products are added."
                        value={states.subscribedNotifications.timed}
                        onToggle={() => actions.toggle("timed")}
                    />
                </View>
            </Accordion>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        borderRadius: 26,
        borderCurve: "continuous",
        marginHorizontal: 16,
        paddingHorizontal: 18,
        paddingTop: 18,
        overflow: "hidden",
    },
    header: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 14,
    },
    titleContainer: {
        flexDirection: "row",
        alignItems: "center",
        flex: 1,
        gap: 12,
    },
    textContainer: {
        flex: 1,
    },
    iconWrapper: {
        width: 30,
        height: 30,
        borderRadius: 7,
        borderCurve: "continuous",
        justifyContent: "center",
        alignItems: "center",
    },
    title: {
        fontSize: 17,
        fontWeight: "400",
    },
    subtitle: {
        fontSize: 13,
        marginTop: 2,
    },
    accordion: {
        marginTop: 20,
    },
    settingsList: {
        gap: 12,
    },
})
