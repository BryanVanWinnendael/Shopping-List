import { StyleSheet, Text, View } from "react-native"
import { Expand } from "lucide-react-native"
import { Card, RoundButton, SectionTitle } from "@/components/ui"
import StartCooking from "@/features/cooking/components/startCooking"
import useThemes from "@/theme/useThemes"
import { DISPLAY_FONT, SPACING } from "@/theme/tokens"
import { OnlineRecipeDetails } from "@/types/generated/models/online_recipe_details"

type Props = {
    recipe: OnlineRecipeDetails
    open: () => void
}

const BADGE_SIZE = 28

export default function Instructions({ recipe, open }: Props) {
    const { vars } = useThemes()

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <SectionTitle style={styles.title}>Instructions</SectionTitle>

                <RoundButton Icon={Expand} label="Expand instructions" onPress={open} size={36} />
            </View>

            {!!recipe.instructions?.length && (
                <StartCooking
                    recipe={{
                        title: recipe.title,
                        steps: recipe.instructions,
                        ingredients: (recipe.ingredients ?? []).map((name) => ({ name })),
                    }}
                />
            )}

            {!!recipe.instructions?.length && (
                <Card style={styles.card}>
                    {recipe.instructions.map((instruction, index) => (
                        <View key={`${index}-${instruction}`} style={styles.step}>
                            <View style={[styles.badge, { backgroundColor: vars.tints.sky }]}>
                                <Text style={[styles.badgeText, { color: vars.textColor }]}>{index + 1}</Text>
                            </View>
                            <Text style={[styles.stepText, { color: vars.textColor }]}>{instruction}</Text>
                        </View>
                    ))}
                </Card>
            )}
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
        gap: SPACING.l,
    },
    step: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: SPACING.m,
    },
    badge: {
        width: BADGE_SIZE,
        height: BADGE_SIZE,
        borderRadius: BADGE_SIZE * 0.34,
        borderCurve: "continuous",
        alignItems: "center",
        justifyContent: "center",
    },
    badgeText: {
        fontFamily: DISPLAY_FONT,
        fontSize: 14,
        fontWeight: "700",
    },
    stepText: {
        flex: 1,
        fontSize: 16,
        lineHeight: 23,
        paddingTop: 2,
    },
})
