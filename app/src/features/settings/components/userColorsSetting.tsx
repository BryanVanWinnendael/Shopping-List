import { Fragment } from "react"
import { StyleSheet, View } from "react-native"
import { Users } from "lucide-react-native"

import { useSettingsStore } from "@/features/settings/useSettingsStore"
import { USERS_ARRAY } from "@/lib/constants"
import Accordion from "@/components/accordion"
import UserColor from "@/features/settings/components/userColor"
import CustomSwitch from "@/components/customSwitch"
import { RowDivider } from "@/components/ui"
import { ROW_DIVIDER_INSET, SettingsRow } from "@/features/settings/components/row"

export default function UserColorsSetting() {
    const { setUserColors, userColors } = useSettingsStore()

    return (
        <SettingsRow
            Icon={Users}
            tint="lilac"
            title="User colors"
            subtitle="Give each person's name its own color"
            right={
                <CustomSwitch
                    value={userColors.enabled}
                    onChange={(val) =>
                        setUserColors({
                            ...userColors,
                            enabled: val,
                        })
                    }
                />
            }
        >
            <Accordion expanded={userColors.enabled} contentStyle={styles.accordionContent}>
                <View>
                    {USERS_ARRAY.map((user, index) => (
                        <Fragment key={index}>
                            <RowDivider inset={ROW_DIVIDER_INSET} />
                            <UserColor user={user} />
                        </Fragment>
                    ))}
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
