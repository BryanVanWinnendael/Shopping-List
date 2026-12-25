import { StyleSheet, View } from "react-native"
import ScreenPlaceholder from "@/components/screenPlaceholder"
import Skeleton, { RowGroupSkeleton } from "@/components/skeleton"
import { BORDER_RADIUS_FULL, SPACING } from "@/theme/tokens"
import useThemes from "@/theme/useThemes"

// How many rows the first sections have.
const SECTIONS = [2, 1, 4, 1]

/** Has the same sizes as Section and SettingsRow. */
export default function SettingsSkeleton({ top }: { top: number }) {
    const { vars } = useThemes()

    return (
        <ScreenPlaceholder top={top} style={{ backgroundColor: vars.groupedBackgroundColor }}>
            {SECTIONS.map((rows, index) => (
                <View key={index} style={styles.section}>
                    <View style={styles.heading}>
                        <Skeleton delay={index * 120} style={styles.title} />
                    </View>
                    <RowGroupSkeleton rows={rows} badge={36} />
                </View>
            ))}
        </ScreenPlaceholder>
    )
}

const styles = StyleSheet.create({
    section: {
        marginBottom: SPACING.xl,
    },
    heading: {
        height: 24,
        justifyContent: "center",
        marginHorizontal: 4,
        marginBottom: SPACING.s,
    },
    title: {
        width: 120,
        height: 18,
        borderRadius: BORDER_RADIUS_FULL,
    },
})
