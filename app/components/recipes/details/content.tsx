import { Linking, StyleSheet, Text, View } from "react-native"
import Animated, { SharedValue, useAnimatedScrollHandler } from "react-native-reanimated"
import { Clock, ExternalLink, LucideIcon, MapPin, Users } from "lucide-react-native"
import IngredientsList from "@/components/recipes/details/ingredientsList"
import Instructions from "@/components/recipes/details/instructions"
import { HERO_HEIGHT } from "@/components/recipes/details/background"
import { MEAL_ICONS } from "@/components/recipes/mealIcon"
import { DisplayText, PillButton } from "@/components/ui"
import useThemes, { TintKey } from "@/hooks/themes/useThemes"
import { Recipe } from "@/types/generated/models/recipe"
import { BORDER_RADIUS_FULL, SPACING } from "@/lib/theme"

type Props = {
    recipe: Recipe
    open: () => void
    scrollY: SharedValue<number>
}

export default function RecipeContent({ recipe, open, scrollY }: Props) {
    const onScroll = useAnimatedScrollHandler({
        onScroll: (event) => {
            scrollY.set(event.contentOffset.y)
        },
    })

    return (
        <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false}>
            <View style={styles.content}>
                <DisplayText style={styles.title}>{recipe.title}</DisplayText>

                <View style={styles.info}>
                    {recipe.mealType && recipe.mealType !== "Any" ? (
                        <Meta Icon={MEAL_ICONS[recipe.mealType]} text={recipe.mealType} tint="butter" />
                    ) : null}

                    {recipe.country ? <Meta Icon={MapPin} text={recipe.country} tint="sky" /> : null}

                    {recipe.time && recipe.time != 0 ? (
                        <Meta Icon={Clock} text={`${recipe.time} min`} tint="mint" />
                    ) : null}

                    {recipe.persons ? <Meta Icon={Users} text={`${recipe.persons} persons`} tint="lilac" /> : null}
                </View>

                {recipe.ingredients && recipe.ingredients.length > 0 && <IngredientsList recipe={recipe} />}

                {recipe.instructions && <Instructions recipe={recipe} open={open} />}

                {recipe.source && (
                    <PillButton
                        label="View original recipe"
                        variant="ghost"
                        Icon={ExternalLink}
                        onPress={() => Linking.openURL(recipe.source!)}
                        style={styles.source}
                    />
                )}
            </View>
        </Animated.ScrollView>
    )
}

/** Soft tinted info chip: icon in the tint's solid dot colour, ink label. */
function Meta({ Icon, text, tint }: { Icon: LucideIcon; text: string; tint: TintKey }) {
    const { vars } = useThemes()

    return (
        <View style={[styles.meta, { backgroundColor: vars.tints[tint] }]}>
            <Icon size={15} strokeWidth={2.3} color={vars.dots[tint]} />
            <Text style={[styles.metaText, { color: vars.textColor }]}>{text}</Text>
        </View>
    )
}

const styles = StyleSheet.create({
    content: {
        paddingTop: HERO_HEIGHT,
        paddingHorizontal: SPACING.l,
        paddingBottom: 80,
    },
    title: {
        fontSize: 30,
        lineHeight: 36,
        fontWeight: "800",
        letterSpacing: -0.6,
        marginBottom: SPACING.m,
    },
    info: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: SPACING.s,
        marginBottom: SPACING.xl,
    },
    meta: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: BORDER_RADIUS_FULL,
    },
    metaText: {
        fontSize: 14,
        fontWeight: "600",
    },
    source: {
        marginTop: SPACING.xl,
    },
})
