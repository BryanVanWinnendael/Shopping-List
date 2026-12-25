import { memo } from "react"
import { StyleSheet, View } from "react-native"
import { Link } from "expo-router"
import * as Haptics from "expo-haptics"
import { Image } from "expo-image"
import { Pin } from "lucide-react-native"
import { DisplayText } from "@/components/ui"
import { useFlightSource } from "@/components/photo-flight/usePhotoFlight"
import useThemes from "@/theme/useThemes"
import { useViewLaterStore } from "@/features/online-recipes/useViewLaterStore"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_L, BORDER_RADIUS_M, SPACING } from "@/theme/tokens"
import { OnlineRecipe } from "@/types/generated/models/online_recipe"

type Props = {
    recipe: OnlineRecipe
    variant?: "list" | "grid"
}

const PIN_SIZE = 34
const LIST_TITLE = { fontSize: 17, lineHeight: 22, letterSpacing: -0.2 }
const GRID_TITLE = { fontSize: 15, lineHeight: 20, letterSpacing: -0.2 }

function OnlineRecipeCard({ recipe, variant = "list" }: Props) {
    const { vars } = useThemes()
    const toggleViewLater = useViewLaterStore((state) => state.toggleViewLater)
    const isPinned = useViewLaterStore((state) => state.recipes.some(({ url }) => url === recipe.url))
    const isGrid = variant === "grid"
    const flight = useFlightSource(recipe.url, {
        photo: recipe.image,
        title: recipe.title,
        titleStyle: isGrid ? GRID_TITLE : LIST_TITLE,
        colors: [vars.tints.sky, vars.tints.sky],
    })

    return (
        <Link
            href={{
                pathname: "/online-recipes/details",
                params: { url: recipe.url },
            }}
            style={styles.link}
            onPress={flight.onPress}
        >
            <Link.Trigger>
                {/* Link.Trigger renders its child through a Slot, which rejects style arrays. */}
                <View
                    style={StyleSheet.flatten([
                        styles.card,
                        isGrid && styles.gridCard,
                        { backgroundColor: vars.surfaceColor },
                        vars.cardShadow,
                    ])}
                >
                    <View
                        ref={flight.photoRef}
                        collapsable={false}
                        style={[styles.imageTile, { backgroundColor: vars.tints.sky }, flight.hidden && styles.hidden]}
                    >
                        <Image
                            source={recipe.image}
                            style={[styles.image, isGrid ? styles.gridImage : styles.listImage]}
                            contentFit="cover"
                            cachePolicy="memory-disk"
                            onLoad={flight.onPhotoLoad}
                            transition={250}
                        />

                        {isPinned && (
                            <View
                                pointerEvents="none"
                                accessibilityLabel="Saved for later"
                                style={[styles.pin, { backgroundColor: vars.surfaceColor }, vars.floatShadow]}
                            >
                                <Pin size={16} strokeWidth={2.4} color={vars.dots.sky} />
                            </View>
                        )}
                    </View>

                    <View
                        ref={flight.titleRef}
                        collapsable={false}
                        style={[styles.title, flight.hidden && styles.hidden]}
                    >
                        <DisplayText numberOfLines={2} style={isGrid ? GRID_TITLE : LIST_TITLE}>
                            {recipe.title}
                        </DisplayText>
                    </View>
                </View>
            </Link.Trigger>

            <Link.Menu>
                <Link.MenuAction
                    title={isPinned ? "Remove from view later" : "View later"}
                    icon={isPinned ? "pin.slash" : "pin"}
                    onPress={async () => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)

                        await toggleViewLater(recipe)
                    }}
                />
            </Link.Menu>

            <Link.Preview style={styles.preview}>
                <Image source={recipe.image} style={styles.previewImage} contentFit="cover" />
            </Link.Preview>
        </Link>
    )
}

export default memo(OnlineRecipeCard)

const styles = StyleSheet.create({
    link: {
        marginBottom: SPACING.l,
    },
    card: {
        width: "100%",
        borderRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
        padding: SPACING.s,
    },
    gridCard: {
        flex: 1,
    },
    imageTile: {
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
        overflow: "hidden",
    },
    image: {
        width: "100%",
    },
    listImage: {
        height: 170,
    },
    gridImage: {
        height: 130,
    },
    pin: {
        position: "absolute",
        top: SPACING.s,
        right: SPACING.s,
        width: PIN_SIZE,
        height: PIN_SIZE,
        borderRadius: BORDER_RADIUS_FULL,
        alignItems: "center",
        justifyContent: "center",
    },
    title: {
        marginHorizontal: SPACING.s,
        marginTop: SPACING.m,
        marginBottom: SPACING.s,
    },
    hidden: {
        opacity: 0,
    },
    preview: {
        width: 300,
        height: 220,
    },
    previewImage: {
        width: "100%",
        height: "100%",
    },
})
