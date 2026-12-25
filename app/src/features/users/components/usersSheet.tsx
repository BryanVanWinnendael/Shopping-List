import { Fragment, RefObject, useCallback } from "react"
import { ScrollView, StyleSheet, Text, View } from "react-native"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import { Check } from "lucide-react-native"
import { PressableScale } from "pressto"
import { USERS_ARRAY } from "@/lib/constants"
import { User } from "@/types"
import useThemes from "@/theme/useThemes"
import AppBottomSheet, { BottomSheetRef } from "@/components/bottom-sheet/appBottomSheet"
import { Card, RowDivider } from "@/components/ui"
import Avatar from "@/features/users/components/avatar"
import { BORDER_RADIUS_FULL, DISPLAY_FONT, SPACING } from "@/theme/tokens"

type Props = {
    sheetRef: RefObject<BottomSheetRef | null>
}

const SNAP_POINTS = ["40%"]
const AVATAR_SIZE = 40

export default function UsersSheet({ sheetRef }: Props) {
    const { vars } = useThemes()
    const { user, setUser } = useSettingsStore()

    const handleUserChange = useCallback(
        async (newUser: User) => {
            await setUser(newUser)
            sheetRef.current?.close()
        },
        [setUser, sheetRef]
    )

    return (
        <AppBottomSheet ref={sheetRef} snapPoints={SNAP_POINTS}>
            <View style={styles.sheetContainer}>
                <Text accessibilityRole="header" style={[styles.sheetTitle, { color: vars.textColor }]}>
                    Who's shopping?
                </Text>

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                    <Card style={styles.card}>
                        {USERS_ARRAY.map((u, index) => {
                            const isSelected = user === u

                            return (
                                <Fragment key={u}>
                                    {index > 0 && <RowDivider inset={SPACING.l + AVATAR_SIZE + SPACING.m} />}
                                    <PressableScale
                                        onPress={() => handleUserChange(u)}
                                        accessibilityRole="button"
                                        accessibilityState={{ selected: isSelected }}
                                        style={styles.row}
                                    >
                                        <Avatar user={u} size={AVATAR_SIZE} />

                                        <Text
                                            numberOfLines={1}
                                            style={[
                                                styles.userText,
                                                { color: vars.textColor, fontWeight: isSelected ? "700" : "500" },
                                            ]}
                                        >
                                            {u}
                                        </Text>

                                        {isSelected && (
                                            <View style={[styles.check, { backgroundColor: vars.accentColor }]}>
                                                <Check size={15} color={vars.onAccentColor} strokeWidth={3} />
                                            </View>
                                        )}
                                    </PressableScale>
                                </Fragment>
                            )
                        })}
                    </Card>
                </ScrollView>
            </View>
        </AppBottomSheet>
    )
}

const styles = StyleSheet.create({
    sheetContainer: {
        flex: 1,
        paddingHorizontal: SPACING.l,
        paddingTop: SPACING.s,
    },
    sheetTitle: {
        fontFamily: DISPLAY_FONT,
        fontSize: 22,
        fontWeight: "800",
        letterSpacing: -0.3,
        marginHorizontal: 4,
        marginBottom: SPACING.m,
    },
    scrollContent: {
        paddingBottom: SPACING.xl,
    },
    card: {
        padding: 0,
        paddingVertical: SPACING.xs,
    },
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        minHeight: 60,
        paddingHorizontal: SPACING.l,
        paddingVertical: SPACING.s,
    },
    userText: {
        flex: 1,
        fontSize: 17,
    },
    check: {
        width: 26,
        height: 26,
        borderRadius: BORDER_RADIUS_FULL,
        alignItems: "center",
        justifyContent: "center",
    },
})
