import { Linking, StyleSheet, Text, View } from "react-native"
import Animated, { SharedValue, useAnimatedScrollHandler } from "react-native-reanimated"
import { Clock, ExternalLink, LucideIcon, MapPin, Users } from "lucide-react-native"
import IngredientsList from "@/features/recipes/components/details/ingredientsList"
import Instructions from "@/features/recipes/components/details/instructions"
import { MEAL_ICONS } from "@/features/recipes/components/mealIcon"
import { DisplayText, PillButton } from "@/components/ui"
import RecipeBody from "@/components/recipeBody"
import { AppErrorCode } from "@/lib/errors"
import useThemes from "@/theme/useThemes"
import { Recipe } from "@/types/generated/models/recipe"
import { BORDER_RADIUS_FULL, PAGE_TITLE, PHOTO_HEIGHT, SPACING } from "@/theme/tokens"
import { TintKey } from "@/theme/palettes"

type Props = {
    title: string
    /** While PhotoFlight draws the title. */
    titleHidden: boolean
    /** Null until it is loaded. */
    recipe: Recipe | null
    /** Why the recipe isn't there. */
    error: AppErrorCode | null
    onRetry: () => void
    /** The rest comes in once the page has opened. */
    ready: boolean
    open: () => void
    scrollY: SharedValue<number>
}

export default function Content({ title, titleHidden, recipe, error, onRetry, ready, open, scrollY }: Props) {
    const onScroll = useAnimatedScrollHandler({
        onScroll: (event) => {
            scrollY.set(event.contentOffset.y)
        },
    })

    return (
        <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false}>
            <View style={styles.content}>
                <View style={[styles.title, titleHidden && styles.hidden]}>
                    <DisplayText style={PAGE_TITLE}>{title}</DisplayText>
                </View>

                <RecipeBody ready={ready} error={error} onRetry={onRetry}>
                    {recipe && (
                        <>
                            <View style={styles.info}>
                                {recipe.mealType && recipe.mealType !== "Any" ? (
                                    <Meta Icon={MEAL_ICONS[recipe.mealType]} text={recipe.mealType} tint="butter" />
                                ) : null}

                                {recipe.country ? <Meta Icon={MapPin} text={recipe.country} tint="sky" /> : null}

                                {recipe.time && recipe.time != 0 ? (
                                    <Meta Icon={Clock} text={`${recipe.time} min`} tint="mint" />
                                ) : null}

                                {recipe.persons ? (
                                    <Meta Icon={Users} text={`${recipe.persons} persons`} tint="lilac" />
                                ) : null}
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
                        </>
                    )}
                </RecipeBody>
            </View>
        </Animated.ScrollView>
    )
}

/** Soft tinted info chip: icon in the tint's solid dot color, ink label. */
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
        paddingTop: PHOTO_HEIGHT,
        paddingHorizontal: SPACING.l,
        paddingBottom: 80,
    },
    title: {
        marginBottom: SPACING.m,
    },
    hidden: {
        opacity: 0,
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
