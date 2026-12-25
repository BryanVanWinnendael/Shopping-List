import { ReactNode, useEffect } from "react"
import { StyleProp, ViewStyle } from "react-native"
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated"
import { MOTION } from "@/theme/tokens"

type Props = {
    visible: boolean
    children: ReactNode
    style?: StyleProp<ViewStyle>
}

/** Fades its content in when it becomes visible. What is inside can be tapped all along. */
export default function FadeInView({ visible, children, style }: Props) {
    const opacity = useSharedValue(visible ? 1 : 0)

    useEffect(() => {
        opacity.set(withTiming(visible ? 1 : 0, { duration: MOTION.enter }))
    }, [visible, opacity])

    const fadeStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }))

    return (
        <Animated.View pointerEvents="box-none" style={[style, fadeStyle]}>
            {children}
        </Animated.View>
    )
}
