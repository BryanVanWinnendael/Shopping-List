import { StyleSheet, View } from "react-native"
import Animated, { Extrapolation, interpolate, SharedValue, useAnimatedStyle } from "react-native-reanimated"
import CustomImage from "@/components/customImage"
import useThemes from "@/theme/useThemes"
import { BORDER_RADIUS_XL } from "@/theme/tokens"

type Props = {
    url?: string | null
    /** Shown until there is a photo. */
    color: string
    scrollY: SharedValue<number>
}

/** Height of the photo; the content of the screen starts below it. */
export const PHOTO_HEIGHT = 280
const PARALLAX_OFFSET = 80

/** The photo at the top of a recipe: shrinks while scrolling and stretches when pulled down. */
export default function ParallaxPhoto({ url, color, scrollY }: Props) {
    const { vars } = useThemes()

    const containerStyle = useAnimatedStyle(() => {
        const y = scrollY.get()
        const pullDown = Math.max(0, -y)

        return {
            height: interpolate(y, [0, PHOTO_HEIGHT], [PHOTO_HEIGHT, 0], Extrapolation.CLAMP) + pullDown,
        }
    })

    const imageStyle = useAnimatedStyle(() => {
        const y = scrollY.get()
        const pullDown = Math.max(0, -y)

        return {
            height: PHOTO_HEIGHT + pullDown,
            transform: [
                {
                    translateY: interpolate(y, [0, PHOTO_HEIGHT], [0, -PARALLAX_OFFSET], Extrapolation.CLAMP),
                },
            ],
        }
    })

    return (
        <Animated.View style={[styles.container, { backgroundColor: color }, containerStyle]}>
            <Animated.View style={[styles.image, imageStyle]}>
                {!!url && <CustomImage url={url} style={StyleSheet.absoluteFill} />}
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
        height: PHOTO_HEIGHT,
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
