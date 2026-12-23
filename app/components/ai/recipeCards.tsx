import { memo, useState } from "react"
import { ActivityIndicator, Linking, ScrollView, StyleSheet, Text, View } from "react-native"
import { Image } from "expo-image"
import { PressableScale } from "pressto"
import * as Haptics from "expo-haptics"
import {
    ArrowUpRight,
    BookmarkPlus,
    Check,
    ChefHat,
    Clock,
    ExternalLink,
    ListPlus,
    LucideIcon,
    Search,
    Users,
} from "lucide-react-native"
import { DisplayText } from "@/components/ui"
import useThemes from "@/hooks/themes/useThemes"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_L, BORDER_RADIUS_M, DISPLAY_FONT, SPACING } from "@/lib/theme"
import type { ChatCard, RecipeCardData } from "@/lib/ai/actions"

/** Runs an assistant action from a card button; resolves true when it worked. */
export type CardActionRunner = (name: string, args: Record<string, unknown>) => Promise<boolean>

const INGREDIENTS_PREVIEW = 8
const HERO_HEIGHT = 180
const TILE_WIDTH = 156

/** "https://www.dagelijksekost.be/x" -> "dagelijksekost.be" */
const hostOf = (url: string) => url.match(/^https?:\/\/(?:www\.)?([^/?#]+)/i)?.[1] ?? null

const openArgs = (recipe: Pick<RecipeCardData, "recipeId" | "url">) =>
    recipe.recipeId
        ? { screen: "recipe", recipeId: recipe.recipeId }
        : recipe.url
          ? { screen: "online-recipe", url: recipe.url }
          : null

export default function ChatCards({ cards, onAction }: { cards: ChatCard[]; onAction: CardActionRunner }) {
    return (
        <View style={styles.cards}>
            {cards.map((card, index) =>
                card.kind === "recipe" ? (
                    <RecipeCard key={index} recipe={card.recipe} onAction={onAction} />
                ) : (
                    <RecipeRow key={index} recipes={card.recipes} query={card.query} onAction={onAction} />
                )
            )}
        </View>
    )
}

// ---------------------------------------------------------------------------

type ButtonState = "idle" | "busy" | "done"

const RecipeCard = memo(function RecipeCard({
    recipe,
    onAction,
}: {
    recipe: RecipeCardData
    onAction: CardActionRunner
}) {
    const { vars } = useThemes()
    const [showAll, setShowAll] = useState(false)
    const [added, setAdded] = useState<ButtonState>("idle")
    const [saved, setSaved] = useState<ButtonState>("idle")

    const ingredients = showAll ? recipe.ingredients : recipe.ingredients.slice(0, INGREDIENTS_PREVIEW)
    const hidden = recipe.ingredients.length - INGREDIENTS_PREVIEW
    const host = recipe.source && /^https?:\/\//i.test(recipe.source) ? hostOf(recipe.source) : null
    const open = openArgs(recipe)

    const run = async (name: string, args: Record<string, unknown>, setState: (state: ButtonState) => void) => {
        setState("busy")
        const ok = await onAction(name, args)
        setState(ok ? "done" : "idle")
    }

    const addToList = () =>
        run(
            "add_to_shopping_list",
            {
                items: recipe.ingredients.map((name) => ({ name })),
                recipe: { id: recipe.recipeId ?? recipe.source ?? recipe.url ?? recipe.title, title: recipe.title },
            },
            setAdded
        )

    const save = () => run("save_online_recipe", recipe.url ? { url: recipe.url } : {}, setSaved)

    return (
        <View style={[styles.card, { backgroundColor: vars.surfaceColor }, vars.cardShadow]}>
            {recipe.image ? (
                <Image source={recipe.image} style={styles.hero} contentFit="cover" transition={250} />
            ) : (
                <View style={[styles.hero, styles.heroEmpty, { backgroundColor: vars.tints.peach }]}>
                    <ChefHat size={40} color={vars.dots.peach} strokeWidth={1.8} />
                </View>
            )}

            <View style={styles.body}>
                <DisplayText style={styles.title}>{recipe.title}</DisplayText>

                {(!!recipe.time || !!recipe.persons) && (
                    <View style={styles.metaRow}>
                        {!!recipe.time && <Meta Icon={Clock} text={`${recipe.time} min`} />}
                        {!!recipe.persons && (
                            <Meta
                                Icon={Users}
                                text={`${recipe.persons} ${recipe.persons === 1 ? "person" : "persons"}`}
                            />
                        )}
                    </View>
                )}

                {recipe.ingredients.length > 0 && (
                    <View style={styles.section}>
                        <Text style={[styles.sectionTitle, { color: vars.secondaryTextColor }]}>
                            Ingredients · {recipe.ingredients.length}
                        </Text>
                        {ingredients.map((item, index) => (
                            <View key={index} style={styles.ingredient}>
                                <View style={[styles.dot, { backgroundColor: vars.accentColor }]} />
                                <Text style={[styles.ingredientText, { color: vars.textColor }]}>{item}</Text>
                            </View>
                        ))}
                        {hidden > 0 && (
                            <PressableScale
                                onPress={() => setShowAll((value) => !value)}
                                accessibilityRole="button"
                                hitSlop={8}
                                style={styles.more}
                            >
                                <Text style={[styles.moreText, { color: vars.accentColor }]}>
                                    {showAll ? "Show less" : `Show all ${recipe.ingredients.length}`}
                                </Text>
                            </PressableScale>
                        )}
                    </View>
                )}

                {!!host && (
                    <PressableScale
                        onPress={() => Linking.openURL(recipe.source!)}
                        accessibilityRole="link"
                        accessibilityLabel={`Open the original recipe on ${host}`}
                        hitSlop={6}
                        style={styles.source}
                    >
                        <ExternalLink size={14} color={vars.secondaryTextColor} strokeWidth={2.2} />
                        <Text style={[styles.sourceText, { color: vars.secondaryTextColor }]} numberOfLines={1}>
                            {host}
                        </Text>
                    </PressableScale>
                )}

                <View style={styles.actions}>
                    {recipe.ingredients.length > 0 && (
                        <CardButton
                            primary
                            Icon={added === "done" ? Check : ListPlus}
                            label={added === "done" ? "Added" : "Add to list"}
                            state={added}
                            onPress={addToList}
                        />
                    )}
                    {!recipe.recipeId && (
                        <CardButton
                            Icon={saved === "done" ? Check : BookmarkPlus}
                            label={saved === "done" ? "Saved" : "Save"}
                            state={saved}
                            onPress={save}
                        />
                    )}
                    {open && (
                        <CardButton
                            Icon={ArrowUpRight}
                            label="Open"
                            state="idle"
                            onPress={() => onAction("open_screen", open)}
                        />
                    )}
                </View>
            </View>
        </View>
    )
})

function Meta({ Icon, text }: { Icon: LucideIcon; text: string }) {
    const { vars } = useThemes()
    return (
        <View style={[styles.meta, { backgroundColor: vars.tints.sky }]}>
            <Icon size={13} strokeWidth={2.4} color={vars.dots.sky} />
            <Text style={[styles.metaText, { color: vars.textColor }]}>{text}</Text>
        </View>
    )
}

function CardButton({
    Icon,
    label,
    state,
    onPress,
    primary,
}: {
    Icon: LucideIcon
    label: string
    state: ButtonState
    onPress: () => void
    primary?: boolean
}) {
    const { vars } = useThemes()
    const fg = primary ? vars.onAccentColor : vars.accentColor
    return (
        <PressableScale
            onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
                onPress()
            }}
            enabled={state === "idle"}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ disabled: state !== "idle", busy: state === "busy" }}
            style={[
                styles.button,
                { backgroundColor: primary ? vars.accentColor : vars.accentSoftColor },
                state === "done" && styles.buttonDone,
            ]}
        >
            {state === "busy" ? (
                <ActivityIndicator size="small" color={fg} />
            ) : (
                <Icon size={16} color={fg} strokeWidth={2.4} />
            )}
            <Text style={[styles.buttonText, { color: fg }]} numberOfLines={1}>
                {label}
            </Text>
        </PressableScale>
    )
}

// ---------------------------------------------------------------------------

/** A few recipes side by side; tap one to open it. Ends with "Search more" for online results. */
const RecipeRow = memo(function RecipeRow({
    recipes,
    query,
    onAction,
}: {
    recipes: Extract<ChatCard, { kind: "recipes" }>["recipes"]
    query?: string
    onAction: CardActionRunner
}) {
    const { vars } = useThemes()

    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.row}
            // Cards sit flush with the bubbles but scroll to the sheet's edge.
            style={styles.rowScroller}
        >
            {recipes.map((recipe, index) => {
                const open = openArgs(recipe)
                return (
                    <PressableScale
                        key={`${recipe.url ?? recipe.recipeId ?? index}`}
                        onPress={() => open && onAction("open_screen", open)}
                        enabled={!!open}
                        accessibilityRole="button"
                        accessibilityLabel={`Open ${recipe.title}`}
                        style={[styles.tile, { backgroundColor: vars.surfaceColor }, vars.cardShadow]}
                    >
                        {recipe.image ? (
                            <Image source={recipe.image} style={styles.tileImage} contentFit="cover" transition={250} />
                        ) : (
                            <View style={[styles.tileImage, styles.heroEmpty, { backgroundColor: vars.tints.peach }]}>
                                <ChefHat size={28} color={vars.dots.peach} strokeWidth={1.8} />
                            </View>
                        )}
                        <DisplayText numberOfLines={2} style={styles.tileTitle}>
                            {recipe.title}
                        </DisplayText>
                    </PressableScale>
                )
            })}

            {!!query && (
                <PressableScale
                    onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
                        onAction("open_screen", { screen: "online-recipes", query })
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Search more recipes for ${query} on the online recipes page`}
                    style={[styles.tile, styles.moreTile, { backgroundColor: vars.accentSoftColor }]}
                >
                    <View style={[styles.moreIcon, { backgroundColor: vars.accentColor }]}>
                        <Search size={22} color={vars.onAccentColor} strokeWidth={2.4} />
                    </View>
                    <DisplayText style={[styles.moreTitle, { color: vars.accentColor }]}>Search more</DisplayText>
                    <Text numberOfLines={2} style={[styles.moreQuery, { color: vars.secondaryTextColor }]}>
                        "{query}"
                    </Text>
                </PressableScale>
            )}
        </ScrollView>
    )
})

const styles = StyleSheet.create({
    cards: {
        gap: SPACING.m,
        marginTop: SPACING.s,
    },
    card: {
        borderRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
        overflow: "hidden",
    },
    hero: {
        width: "100%",
        height: HERO_HEIGHT,
    },
    heroEmpty: {
        alignItems: "center",
        justifyContent: "center",
    },
    body: {
        padding: SPACING.l,
        gap: SPACING.m,
    },
    title: {
        fontSize: 21,
        lineHeight: 26,
        fontWeight: "800",
        letterSpacing: -0.4,
    },
    metaRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: SPACING.s,
        marginTop: -SPACING.xs,
    },
    meta: {
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        height: 28,
        paddingHorizontal: 10,
        borderRadius: BORDER_RADIUS_FULL,
    },
    metaText: {
        fontFamily: DISPLAY_FONT,
        fontSize: 13,
        fontWeight: "600",
    },
    section: {
        gap: 6,
    },
    sectionTitle: {
        fontSize: 12,
        fontWeight: "700",
        letterSpacing: 0.4,
        textTransform: "uppercase",
        marginBottom: 2,
    },
    ingredient: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 10,
    },
    dot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        marginTop: 8,
    },
    ingredientText: {
        flex: 1,
        fontSize: 15,
        lineHeight: 21,
    },
    more: {
        alignSelf: "flex-start",
        paddingVertical: 2,
    },
    moreText: {
        fontSize: 14,
        fontWeight: "700",
    },
    source: {
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "flex-start",
        gap: 6,
    },
    sourceText: {
        fontSize: 13,
        fontWeight: "600",
    },
    actions: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: SPACING.s,
        marginTop: SPACING.xs,
    },
    button: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        height: 38,
        paddingHorizontal: 14,
        borderRadius: BORDER_RADIUS_FULL,
    },
    buttonDone: {
        opacity: 0.7,
    },
    buttonText: {
        fontFamily: DISPLAY_FONT,
        fontSize: 14,
        fontWeight: "700",
    },
    rowScroller: {
        marginHorizontal: -16,
    },
    row: {
        gap: SPACING.m,
        paddingHorizontal: 16,
        paddingVertical: SPACING.xs,
    },
    tile: {
        width: TILE_WIDTH,
        borderRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
        padding: 6,
    },
    tileImage: {
        width: "100%",
        height: 110,
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
    },
    moreTile: {
        alignItems: "center",
        justifyContent: "center",
        gap: SPACING.s,
        paddingHorizontal: SPACING.m,
    },
    moreIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: "center",
        justifyContent: "center",
    },
    moreTitle: {
        fontSize: 15,
        fontWeight: "700",
    },
    moreQuery: {
        fontSize: 13,
        textAlign: "center",
    },
    tileTitle: {
        fontSize: 15,
        lineHeight: 19,
        fontWeight: "700",
        paddingHorizontal: 6,
        paddingTop: SPACING.s,
        paddingBottom: 6,
        minHeight: 38 + SPACING.s + 6,
    },
})
