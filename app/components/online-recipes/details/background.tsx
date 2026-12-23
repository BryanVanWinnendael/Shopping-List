import { StyleSheet, View } from "react-native"
import Animated, { Extrapolation, interpolate, SharedValue, useAnimatedStyle } from "react-native-reanimated"
import CustomImage from "@/components/customImage"
import useThemes from "@/hooks/themes/useThemes"
import { BORDER_RADIUS_XL } from "@/lib/theme"
import { OnlineRecipeDetails } from "@/types/generated/models/online_recipe_details"

type Props = {
    recipe: OnlineRecipeDetails | null
    scrollY: SharedValue<number>
}

export const IMAGE_HEIGHT = 280
const PARALLAX_OFFSET = 80

export default function Background({ recipe, scrollY }: Props) {
    const { vars } = useThemes()
    const imageUrl = recipe?.image

    const containerStyle = useAnimatedStyle(() => {
        const y = scrollY.get()
        const pullDown = Math.max(0, -y)

        return {
            height: interpolate(y, [0, IMAGE_HEIGHT], [IMAGE_HEIGHT, 0], Extrapolation.CLAMP) + pullDown,
        }
    })

    const imageStyle = useAnimatedStyle(() => {
        const y = scrollY.get()
        const pullDown = Math.max(0, -y)

        return {
            height: IMAGE_HEIGHT + pullDown,
            transform: [
                {
                    translateY: interpolate(y, [0, IMAGE_HEIGHT], [0, -PARALLAX_OFFSET], Extrapolation.CLAMP),
                },
            ],
        }
    })

    return (
        <Animated.View style={[styles.container, { backgroundColor: vars.tints.sky }, containerStyle]}>
            <Animated.View style={[styles.image, imageStyle]}>
                {!!imageUrl && <CustomImage url={imageUrl} style={StyleSheet.absoluteFill} />}
            </Animated.View>

            {/* The top of the cream content sheet: it rides the bottom edge of the hero as it shrinks. */}
            <View pointerEvents="none" style={[styles.lip, { backgroundColor: vars.backgroundColor }]} />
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
        right: 0,
        height: IMAGE_HEIGHT,
    },
    lip: {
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
