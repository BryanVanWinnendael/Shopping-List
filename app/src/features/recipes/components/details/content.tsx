import { Linking, StyleSheet, Text, View } from "react-native"
import Animated, { SharedValue, useAnimatedScrollHandler } from "react-native-reanimated"
import { Clock, ExternalLink, LucideIcon, MapPin, Users } from "lucide-react-native"
import IngredientsList from "@/features/recipes/components/details/ingredientsList"
import Instructions from "@/features/recipes/components/details/instructions"
import { MEAL_ICONS } from "@/features/recipes/components/mealIcon"
import { DisplayText, PillButton } from "@/components/ui"
import RecipeBody from "@/components/recipeBody"
import { AppErrorCode } from "@/lib/errors"
import { plural } from "@/lib/utils"
import useThemes from "@/theme/useThemes"
import { RecipePage } from "@/features/recipes/types"
import { RecipeSummary } from "@/types/generated/models/recipe_summary"
import { BORDER_RADIUS_FULL, PAGE_TITLE, PHOTO_HEIGHT, SPACING } from "@/theme/tokens"
import { TintKey } from "@/theme/palettes"

type Props = {
    title: string
    /** While PhotoFlight draws the title. */
    titleHidden: boolean
    /** Null until it is loaded. */
    recipe: RecipePage | null
    /** What the list knows about it, to show until then. */
    summary?: RecipeSummary | null
    /** Why the recipe isn't there. */
    error: AppErrorCode | null
    onRetry: () => void
    /** The rest comes in once the page has opened. */
    ready: boolean
    open: () => void
    scrollY: SharedValue<number>
}

export default function Content({ title, titleHidden, recipe, summary, error, onRetry, ready, open, scrollY }: Props) {
    const known = recipe ?? summary

    const onScroll = useAnimatedScrollHandler({
        onScroll: (event) => {
            scrollY.set(event.contentOffset.y)
        },
    })

    return (
        <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false}>
            <View style={styles.content}>
                <View accessibilityRole="header" style={[styles.title, titleHidden && styles.hidden]}>
                    <DisplayText style={PAGE_TITLE}>{title}</DisplayText>
                </View>

                <RecipeBody
                    ready={ready}
                    isLoaded={!!recipe}
                    error={error}
                    onRetry={onRetry}
                    sections={[
                        known && hasInfo(known) && <Info recipe={known} />,
                        !!recipe?.ingredients?.length && <IngredientsList recipe={recipe} />,
                        recipe?.instructions && <Instructions recipe={recipe} open={open} />,
                        recipe?.source && (
                            <PillButton
                                label="View original recipe"
                                variant="ghost"
                                Icon={ExternalLink}
                                onPress={() => Linking.openURL(recipe.source!)}
                                style={styles.source}
                            />
                        ),
                    ]}
                />
            </View>
        </Animated.ScrollView>
    )
}

type InfoValues = Pick<RecipePage, "mealType" | "country" | "time" | "persons">

const hasMeal = ({ mealType }: InfoValues) => !!mealType && mealType !== "Any"
const hasInfo = (recipe: InfoValues) => hasMeal(recipe) || !!recipe.country || !!recipe.time || !!recipe.persons

/** The chips under the title. */
function Info({ recipe }: { recipe: InfoValues }) {
    const { mealType, country, time, persons } = recipe

    return (
        <View style={styles.info}>
            {mealType && hasMeal(recipe) ? <Meta Icon={MEAL_ICONS[mealType]} text={mealType} tint="butter" /> : null}
            {country ? <Meta Icon={MapPin} text={country} tint="sky" /> : null}
            {time ? <Meta Icon={Clock} text={`${time} min`} tint="mint" /> : null}
            {persons ? <Meta Icon={Users} text={plural(persons, "person")} tint="lilac" /> : null}
        </View>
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
