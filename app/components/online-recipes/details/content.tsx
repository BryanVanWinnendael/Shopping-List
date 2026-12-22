import { Linking, StyleSheet, Text, View } from "react-native"
import Animated, { SharedValue, useAnimatedScrollHandler } from "react-native-reanimated"
import { Clock, ExternalLink, LucideIcon, Users } from "lucide-react-native"
import { IMAGE_HEIGHT } from "@/components/online-recipes/details/background"
import IngredientsList from "@/components/online-recipes/details/ingredientsList"
import Instructions from "@/components/online-recipes/details/instructions"
import { PillButton } from "@/components/ui"
import useThemes from "@/hooks/themes/useThemes"
import { BORDER_RADIUS_FULL, DISPLAY_FONT, SPACING } from "@/lib/theme"
import { OnlineRecipeDetails } from "@/types/generated/models/online_recipe_details"

type Props = {
    recipe: OnlineRecipeDetails
    open: () => void
    scrollY: SharedValue<number>
}

export default function RecipeContent({ recipe, open, scrollY }: Props) {
    const { vars } = useThemes()

    const onScroll = useAnimatedScrollHandler({
        onScroll: (event) => {
            scrollY.set(event.contentOffset.y)
        },
    })

    const { source } = recipe
    const hasTime = !!recipe.time && recipe.time !== 0
    const hasIngredients = !!recipe.ingredients?.length

    return (
        <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false}>
            <View style={styles.content}>
                <Text accessibilityRole="header" style={[styles.title, { color: vars.textColor }]}>
                    {recipe.title}
                </Text>

                {(hasTime || !!recipe.persons) && (
                    <View style={styles.info}>
                        {hasTime && <Meta Icon={Clock} text={`${recipe.time} min`} />}
                        {!!recipe.persons && (
                            <Meta
                                Icon={Users}
                                text={`${recipe.persons} ${recipe.persons === 1 ? "person" : "persons"}`}
                            />
                        )}
                    </View>
                )}

                {hasIngredients && <IngredientsList recipe={recipe} />}

                {!!recipe.instructions && <Instructions recipe={recipe} open={open} />}

                {!!source && (
                    <PillButton
                        label="View original recipe"
                        variant="ghost"
                        Icon={ExternalLink}
                        onPress={() => Linking.openURL(source)}
                        style={styles.source}
                    />
                )}
            </View>
        </Animated.ScrollView>
    )
}

function Meta({ Icon, text }: { Icon: LucideIcon; text: string }) {
    const { vars } = useThemes()

    return (
        <View style={[styles.meta, { backgroundColor: vars.tints.sky }]}>
            <Icon size={15} strokeWidth={2.4} color={vars.dots.sky} />
            <Text style={[styles.metaText, { color: vars.textColor }]}>{text}</Text>
        </View>
    )
}

const styles = StyleSheet.create({
    content: {
        // The cream sheet's rounded top is drawn by the hero (Background); text starts just under it.
        paddingTop: IMAGE_HEIGHT,
        paddingHorizontal: SPACING.l,
        paddingBottom: 80,
    },
    title: {
        fontFamily: DISPLAY_FONT,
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
        height: 32,
        borderRadius: BORDER_RADIUS_FULL,
    },
    metaText: {
        fontFamily: DISPLAY_FONT,
        fontSize: 14,
        fontWeight: "600",
    },
    source: {
        marginTop: SPACING.xl,
    },
})
