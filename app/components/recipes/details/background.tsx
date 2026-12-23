import { StyleSheet, View } from "react-native"
import Animated, { Extrapolation, interpolate, SharedValue, useAnimatedStyle } from "react-native-reanimated"
import CustomImage from "@/components/customImage"
import useThemes from "@/hooks/themes/useThemes"
import { Recipe } from "@/types/generated/models/recipe"
import { BORDER_RADIUS_XL } from "@/lib/theme"

/** Height of the hero photo; the content below starts here. */
export const HERO_HEIGHT = 280

type Props = {
    recipe: Recipe
    scrollY: SharedValue<number>
}

export default function Background({ recipe, scrollY }: Props) {
    const { vars } = useThemes()

    const containerStyle = useAnimatedStyle(() => {
        const y = scrollY.get()
        const pullDown = Math.max(0, -y)

        return {
            height: interpolate(y, [0, HERO_HEIGHT], [HERO_HEIGHT, 0], Extrapolation.CLAMP) + pullDown,
        }
    })

    const imageStyle = useAnimatedStyle(() => {
        const y = scrollY.get()
        const pullDown = Math.max(0, -y)

        return {
            height: HERO_HEIGHT + pullDown,
            transform: [
                {
                    translateY: interpolate(y, [0, HERO_HEIGHT], [0, -80], Extrapolation.CLAMP),
                },
            ],
        }
    })

    return (
        <Animated.View style={[styles.container, containerStyle]}>
            <Animated.View style={[styles.image, { backgroundColor: vars.tints.peach }, imageStyle]}>
                {recipe.banner && <CustomImage url={recipe.banner} style={StyleSheet.absoluteFill} />}
            </Animated.View>

            {/* The cream content sheet's rounded top edge, riding the bottom of the photo. */}
            <View pointerEvents="none" style={[styles.sheetEdge, { backgroundColor: vars.backgroundColor }]} />
        </Animated.View>
    )
}

const styles = StyleSheet.create({
    container: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        overflow: "hidden",
        zIndex: 10,
    },
    image: {
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: HERO_HEIGHT,
    },
    sheetEdge: {
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height: BORDER_RADIUS_XL,
        borderTopLeftRadius: BORDER_RADIUS_XL,
        borderTopRightRadius: BORDER_RADIUS_XL,
        borderCurve: "continuous",
    },
})
