import { StyleSheet, View } from "react-native"
import ScreenPlaceholder from "@/components/screenPlaceholder"
import Skeleton, { RowGroupSkeleton } from "@/components/skeleton"
import { BORDER_RADIUS_FULL, SPACING } from "@/theme/tokens"

/** Has the same sizes as the hint and the CategoryRowGroup of both category screens. */
export default function CategoryListSkeleton({ top }: { top: number }) {
    return (
        <ScreenPlaceholder top={top} style={styles.toEdges}>
            <View style={styles.hint}>
                <Skeleton style={styles.hintText} />
            </View>
            <RowGroupSkeleton rows={9} badge={40} />
        </ScreenPlaceholder>
    )
}

const styles = StyleSheet.create({
    // The screens have side padding; without this the shadows are cut off.
    toEdges: {
        left: -SPACING.l,
        right: -SPACING.l,
    },
    hint: {
        height: 19,
        justifyContent: "center",
        marginHorizontal: 4,
        marginBottom: SPACING.m,
    },
    hintText: {
        width: "75%",
        height: 12,
        borderRadius: BORDER_RADIUS_FULL,
    },
})
