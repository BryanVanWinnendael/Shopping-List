import { Linking, StyleSheet, Text, View } from "react-native"
import Animated, { SharedValue, useAnimatedScrollHandler } from "react-native-reanimated"
import { Clock, ExternalLink, LucideIcon, Users } from "lucide-react-native"
import IngredientsList from "@/features/online-recipes/components/details/ingredientsList"
import Instructions from "@/features/online-recipes/components/details/instructions"
import { DisplayText, PillButton } from "@/components/ui"
import RecipeBody from "@/components/recipeBody"
import { AppErrorCode } from "@/lib/errors"
import { plural } from "@/lib/utils"
import useThemes from "@/theme/useThemes"
import { BORDER_RADIUS_FULL, DISPLAY_FONT, PAGE_TITLE, PHOTO_HEIGHT, SPACING } from "@/theme/tokens"
import { OnlineRecipeDetails } from "@/types/generated/models/online_recipe_details"

type Props = {
    title: string
    /** While PhotoFlight draws the title. */
    titleHidden: boolean
    /** Null until it is loaded. */
    recipe: OnlineRecipeDetails | null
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
                <View accessibilityRole="header" style={[styles.title, titleHidden && styles.hidden]}>
                    <DisplayText style={PAGE_TITLE}>{title}</DisplayText>
                </View>

                <RecipeBody
                    ready={ready}
                    isLoaded={!!recipe}
                    error={error}
                    onRetry={onRetry}
                    sections={[
                        !!(recipe?.time || recipe?.persons) && <Info recipe={recipe} />,
                        !!recipe?.ingredients?.length && <IngredientsList recipe={recipe} />,
                        recipe?.instructions && <Instructions recipe={recipe} open={open} />,
                        recipe?.source && (
                            <PillButton
                                label="View original recipe"
                                variant="ghost"
                                Icon={ExternalLink}
                                onPress={() => Linking.openURL(recipe.source)}
                                style={styles.source}
                            />
                        ),
                    ]}
                />
            </View>
        </Animated.ScrollView>
    )
}

/** The chips under the title. */
function Info({ recipe: { time, persons } }: { recipe: OnlineRecipeDetails }) {
    return (
        <View style={styles.info}>
            {!!time && <Meta Icon={Clock} text={`${time} min`} />}
            {!!persons && <Meta Icon={Users} text={plural(persons, "person")} />}
        </View>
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
