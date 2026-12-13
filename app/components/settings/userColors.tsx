import { StyleSheet, Text, View } from "react-native"
import { Users } from "lucide-react-native"

import { useSettingsStore } from "@/stores/useSettingsStore"
import { USERS_ARRAY } from "@/lib/constants"
import Accordion from "@/components/accordion"
import UserColor from "@/components/settings/userColor"
import CustomSwitch from "@/components/customSwitch"
import useThemes from "@/hooks/themes/useThemes"

export default function UserColors() {
    const { vars, theme } = useThemes()
    const { setUserColors, userColors } = useSettingsStore()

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
                        <Users size={18} strokeWidth={2} color="#FFFFFF" />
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
                            User Colors
                        </Text>

                        <Text
                            style={[
                                styles.subtitle,
                                {
                                    color: vars.secondaryTextColor,
                                },
                            ]}
                        >
                            Enable custom label colors for each user
                        </Text>
                    </View>
                </View>

                <CustomSwitch
                    value={userColors.enabled}
                    onChange={(val) =>
                        setUserColors({
                            ...userColors,
                            enabled: val,
                        })
                    }
                />
            </View>

            <Accordion expanded={userColors.enabled} style={styles.accordion}>
                <View style={styles.userList}>
                    {USERS_ARRAY.map((user, index) => (
                        <UserColor user={user} key={index} />
                    ))}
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
    userList: {
        gap: 12,
    },
})
