import { Fragment } from "react"
import { StyleSheet, Text, View } from "react-native"
import { Expand } from "lucide-react-native"
import useThemes from "@/theme/useThemes"
import { RecipePage } from "@/features/recipes/types"
import StartCooking from "@/features/cooking/components/startCooking"
import { Card, RoundButton, RowDivider, SectionTitle } from "@/components/ui"
import { DISPLAY_FONT, SPACING } from "@/theme/tokens"

type Props = {
    recipe: RecipePage
    open: () => void
}

const STEP_BADGE = 28

export default function Instructions({ recipe, open }: Props) {
    const { vars } = useThemes()

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <SectionTitle style={styles.title}>Instructions</SectionTitle>

                <RoundButton Icon={Expand} label="Open instructions full screen" size={38} onPress={open} />
            </View>

            {!!recipe.instructions?.length && (
                <StartCooking
                    recipe={{
                        title: recipe.title,
                        steps: recipe.instructions,
                        ingredients: (recipe.ingredients ?? []).map(({ product, url }) => ({ name: product, url })),
                    }}
                />
            )}

            {!!recipe.instructions?.length && (
                <Card style={styles.card}>
                    {recipe.instructions.map((instruction, index) => (
                        <Fragment key={index}>
                            {index > 0 && <RowDivider inset={STEP_BADGE + SPACING.m} />}

                            <View style={styles.row}>
                                <StepBadge number={index + 1} />

                                <Text style={[styles.text, { color: vars.textColor }]}>{instruction}</Text>
                            </View>
                        </Fragment>
                    ))}
                </Card>
            )}
        </View>
    )
}

/** Mint number badge for a recipe step. */
export function StepBadge({ number, size = STEP_BADGE }: { number: number; size?: number }) {
    const { vars } = useThemes()

    return (
        <View
            style={[
                styles.badge,
                {
                    width: size,
                    height: size,
                    borderRadius: size * 0.34,
                    backgroundColor: vars.tints.mint,
                },
            ]}
        >
            <Text style={[styles.badgeText, { color: vars.accentColor, fontSize: size * 0.5 }]}>{number}</Text>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        marginTop: SPACING.xl,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: SPACING.m,
    },
    title: {
        marginBottom: 0,
    },
    card: {
        paddingVertical: 6,
    },
    row: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: SPACING.m,
        paddingVertical: SPACING.m,
    },
    badge: {
        borderCurve: "continuous",
        alignItems: "center",
        justifyContent: "center",
    },
    badgeText: {
        fontFamily: DISPLAY_FONT,
        fontWeight: "800",
    },
    text: {
        flex: 1,
        fontSize: 16,
        lineHeight: 23,
        paddingTop: 2,
    },
})
