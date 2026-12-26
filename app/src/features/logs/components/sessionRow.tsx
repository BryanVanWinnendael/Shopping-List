import { memo } from "react"
import { StyleSheet, Text, View } from "react-native"
import { PressableScale } from "pressto"
import { Clock } from "lucide-react-native"
import { AccordionChevron } from "@/components/accordion"
import { RowDivider, TintBadge } from "@/components/ui"
import { countActions, formatSessionTime, LogSession } from "@/features/logs/logSessions"
import { BORDER_RADIUS_L, SPACING } from "@/theme/tokens"
import useThemes from "@/theme/useThemes"

const BADGE = 38

type Props = {
    session: LogSession
    open: boolean
    onPress: (id: string) => void
}

/** When someone used the app. A tap shows what they did. */
function SessionRow({ session, open, onPress }: Props) {
    const { vars } = useThemes()
    const { entries, errors } = session

    return (
        <View style={[{ backgroundColor: vars.surfaceColor }, styles.session, !open && styles.closed]}>
            <PressableScale
                onPress={() => onPress(session.id)}
                accessibilityRole="button"
                accessibilityState={{ expanded: open }}
                style={styles.row}
            >
                <TintBadge Icon={Clock} tint={errors ? "peach" : "mint"} size={BADGE} />

                <View style={styles.text}>
                    <Text numberOfLines={1} style={[styles.time, { color: vars.textColor }]}>
                        {formatSessionTime(session)}
                    </Text>
                    <Text
                        numberOfLines={1}
                        style={[styles.details, { color: errors ? vars.dangerColor : vars.secondaryTextColor }]}
                    >
                        {countActions(entries.length, errors)}
                    </Text>
                </View>

                <AccordionChevron expanded={open} />
            </PressableScale>

            {open ? <RowDivider /> : null}
        </View>
    )
}

export default memo(SessionRow)

const styles = StyleSheet.create({
    text: {
        flex: 1,
        minWidth: 0,
        gap: 2,
    },
    details: {
        fontSize: 13,
        lineHeight: 18,
    },
    session: {
        marginTop: SPACING.m,
        borderTopLeftRadius: BORDER_RADIUS_L,
        borderTopRightRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
    },
    closed: {
        borderBottomLeftRadius: BORDER_RADIUS_L,
        borderBottomRightRadius: BORDER_RADIUS_L,
    },
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        minHeight: 64,
        paddingHorizontal: SPACING.l,
        paddingVertical: SPACING.m,
    },
    time: {
        fontSize: 16,
        fontWeight: "600",
    },
})
