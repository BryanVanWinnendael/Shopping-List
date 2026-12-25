import { memo } from "react"
import { StyleSheet, Text, View } from "react-native"
import { Link } from "expo-router"
import * as Haptics from "expo-haptics"
import { useSettingsStore } from "@/features/settings/useSettingsStore"
import { useRecipesStore } from "@/features/recipes/useRecipesStore"
import { useFlightSource } from "@/components/photo-flight/usePhotoFlight"
import { plural } from "@/lib/utils"
import useThemes from "@/theme/useThemes"
import { Image } from "expo-image"
import { Clock, EyeOff, Globe, LucideIcon, MapPin, Users } from "lucide-react-native"
import { RecipeSummary } from "@/types/generated/models/recipe_summary"
import { deleteRecipe } from "@/features/recipes/recipeActions"
import { Card, DisplayText } from "@/components/ui"
import { MEAL_ICONS } from "@/features/recipes/components/mealIcon"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_L, BORDER_RADIUS_M, SPACING } from "@/theme/tokens"

type Props = {
    recipe: RecipeSummary
}

// Memoized, and selects only what it shows: there is one for every recipe in the list.
export default memo(function RecipeCard({ recipe }: Props) {
    const { vars } = useThemes()
    const toggleFavorite = useRecipesStore((state) => state.toggleFavorite)
    const isFavorite = useRecipesStore((state) => state.favoriteRecipes.some(({ id }) => id === recipe.id))
    const canEdit = useSettingsStore((state) => state.user === recipe.user)

    const flight = useFlightSource(recipe.id, {
        photo: recipe.banner,
        title: recipe.title,
        titleStyle: styles.recipeTitle,
        colors: [vars.secondaryBackgroundColor, vars.tints.peach],
    })

    const hasMeal = !!recipe.mealType && recipe.mealType !== "Any"
    const hasTime = Number(recipe.time) > 0
    const hasPersons = Number(recipe.persons) > 0
    const hasMeta = hasMeal || !!recipe.country || hasTime || hasPersons

    return (
        <Link
            href={{
                pathname: `/recipes/${recipe.id}`,
                params: {
                    title: recipe.title,
                },
            }}
            key={recipe.id}
            onPress={flight.onPress}
            style={styles.link}
        >
            <Link.Trigger>
                <Card style={styles.card}>
                    <View
                        ref={flight.photoRef}
                        collapsable={false}
                        style={[
                            styles.imageWrapper,
                            { backgroundColor: vars.secondaryBackgroundColor },
                            flight.hidden && styles.hidden,
                        ]}
                    >
                        {recipe.banner ? (
                            <Image
                                source={recipe.banner}
                                style={styles.recipeImage}
                                placeholder={recipe.banner.replace("large-", "small-")}
                                placeholderContentFit="cover"
                                contentFit="cover"
                                cachePolicy="memory-disk"
                                onLoad={flight.onPhotoLoad}
                                transition={250}
                            />
                        ) : (
                            <View style={styles.recipeImage} />
                        )}

                        {(recipe.isSaved || !recipe.public) && (
                            <View pointerEvents="none" style={styles.indicators}>
                                {recipe.isSaved && (
                                    <View style={[styles.indicator, { backgroundColor: vars.surfaceColor }]}>
                                        <Globe size={15} strokeWidth={2.3} color={vars.dots.sky} />
                                    </View>
                                )}

                                {!recipe.public && (
                                    <View style={[styles.indicator, { backgroundColor: vars.surfaceColor }]}>
                                        <EyeOff size={15} strokeWidth={2.3} color={vars.secondaryTextColor} />
                                    </View>
                                )}
                            </View>
                        )}
                    </View>

                    <View style={styles.body}>
                        <View ref={flight.titleRef} collapsable={false} style={flight.hidden && styles.hidden}>
                            <DisplayText style={styles.recipeTitle} numberOfLines={2}>
                                {recipe.title}
                            </DisplayText>
                        </View>

                        {hasMeta && (
                            <View style={styles.metaRow}>
                                {hasMeal && recipe.mealType && (
                                    <Meta Icon={MEAL_ICONS[recipe.mealType]} text={recipe.mealType} />
                                )}
                                {!!recipe.country && <Meta Icon={MapPin} text={recipe.country} />}
                                {hasTime && <Meta Icon={Clock} text={`${recipe.time} min`} />}
                                {hasPersons && <Meta Icon={Users} text={plural(Number(recipe.persons), "person")} />}
                            </View>
                        )}
                    </View>
                </Card>
            </Link.Trigger>

            <Link.Menu>
                <Link.MenuAction
                    title={isFavorite ? "Unfavorite" : "Favorite"}
                    icon={isFavorite ? "star.slash" : "star"}
                    onPress={async () => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)

                        toggleFavorite(recipe)
                    }}
                />

                {recipe.isSaved && (
                    <Link.MenuAction
                        title="Saved from online recipes"
                        icon="globe"
                        onPress={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
                        }}
                    />
                )}

                {!recipe.public && (
                    <Link.MenuAction
                        title="Private recipe"
                        icon="eye.slash"
                        onPress={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
                        }}
                    />
                )}

                {canEdit && (
                    <Link.MenuAction
                        title="Delete"
                        destructive
                        icon="trash"
                        onPress={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)

                            deleteRecipe(recipe.id)
                        }}
                    />
                )}
            </Link.Menu>

            <Link.Preview style={styles.preview}>
                <View style={[styles.previewCard, { backgroundColor: vars.secondaryBackgroundColor }]}>
                    {recipe.banner ? (
                        <Image
                            source={recipe.banner}
                            style={styles.previewImage}
                            placeholder={recipe.banner.replace("large-", "small-")}
                            placeholderContentFit="cover"
                            contentFit="cover"
                            transition={250}
                        />
                    ) : null}
                </View>
            </Link.Preview>
        </Link>
    )
})

/** Quiet meta pill under the title: icon + short label. */
function Meta({ Icon, text }: { Icon: LucideIcon; text: string }) {
    const { vars } = useThemes()

    return (
        <View style={[styles.meta, { backgroundColor: vars.secondaryBackgroundColor }]}>
            <Icon size={13} strokeWidth={2.3} color={vars.secondaryTextColor} />
            <Text style={[styles.metaText, { color: vars.secondaryTextColor }]} numberOfLines={1}>
                {text}
            </Text>
        </View>
    )
}

const styles = StyleSheet.create({
    hidden: {
        opacity: 0,
    },
    link: {
        marginBottom: SPACING.l,
    },
    card: {
        width: "100%",
        padding: 8,
    },
    imageWrapper: {
        overflow: "hidden",
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
    },
    recipeImage: {
        width: "100%",
        height: 170,
    },
    indicators: {
        position: "absolute",
        top: 10,
        right: 10,
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },
    indicator: {
        width: 32,
        height: 32,
        borderRadius: BORDER_RADIUS_FULL,
        alignItems: "center",
        justifyContent: "center",
    },
    body: {
        paddingHorizontal: 10,
        paddingTop: SPACING.m,
        paddingBottom: 8,
        gap: SPACING.s,
    },
    recipeTitle: {
        fontSize: 18,
        lineHeight: 23,
        letterSpacing: -0.2,
    },
    metaRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 6,
    },
    meta: {
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: BORDER_RADIUS_FULL,
    },
    metaText: {
        fontSize: 13,
        fontWeight: "600",
    },
    previewCard: {
        width: "100%",
        height: "100%",
        borderRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
        overflow: "hidden",
    },
    previewImage: {
        width: "100%",
        height: "100%",
    },
    preview: {
        width: 300,
        height: 220,
    },
})
