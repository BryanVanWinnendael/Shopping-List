import { memo, useState } from "react"
import { ActivityIndicator, Linking, StyleSheet, Text, View } from "react-native"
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
    Users,
} from "lucide-react-native"
import { DisplayText } from "@/components/ui"
import useThemes from "@/theme/useThemes"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_L, DISPLAY_FONT, SPACING } from "@/theme/tokens"
import { RecipeCardData } from "@/features/assistant/actions"
import { CardActionRunner, openArgs } from "@/features/assistant/components/cardActions"

const INGREDIENTS_PREVIEW = 8

const HERO_HEIGHT = 180

/** "https://www.dagelijksekost.be/x" -> "dagelijksekost.be" */
const hostOf = (url: string) => url.match(/^https?:\/\/(?:www\.)?([^/?#]+)/i)?.[1] ?? null

// ---------------------------------------------------------------------------

type ButtonState = "idle" | "busy" | "done"

export const RecipeCard = memo(function RecipeCard({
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

const styles = StyleSheet.create({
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
})
