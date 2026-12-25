import { Children, Fragment, type ReactNode } from "react"
import { StyleSheet, View } from "react-native"
import { Card, RowDivider, SectionTitle } from "@/components/ui"
import { ROW_DIVIDER_INSET } from "@/features/settings/components/row"
import { SPACING } from "@/theme/tokens"

type Props = {
    title: string
    children: ReactNode
}

// Garden grouped section: a rounded sentence-case title, then every row of
// the group in one white card with inset hairlines between them.
export default function Section({ title, children }: Props) {
    const rows = Children.toArray(children)

    return (
        <View style={styles.section}>
            <SectionTitle style={styles.heading}>{title}</SectionTitle>

            <Card style={styles.card}>
                {rows.map((row, index) => (
                    <Fragment key={index}>
                        {index > 0 && <RowDivider inset={ROW_DIVIDER_INSET} />}
                        {row}
                    </Fragment>
                ))}
            </Card>
        </View>
    )
}

const styles = StyleSheet.create({
    section: {
        marginHorizontal: SPACING.l,
        marginBottom: SPACING.xl,
    },
    heading: {
        marginHorizontal: 4,
    },
    card: {
        padding: 0,
        paddingVertical: SPACING.xs,
    },
})
