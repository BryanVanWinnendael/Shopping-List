import { ReactNode, useEffect } from "react"
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native"
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated"

type Props = {
    expanded: boolean
    children: ReactNode
    duration?: number
    style?: StyleProp<ViewStyle>
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1)

export default function Accordion({ expanded, children, duration = 250, style }: Props) {
    const contentHeight = useSharedValue(0)
    // 0 = closed, 1 = open. Animated once per toggle; content resizes follow
    // immediately instead of restarting a timing animation.
    const progress = useSharedValue(expanded ? 1 : 0)

    useEffect(() => {
        progress.set(withTiming(expanded ? 1 : 0, { duration, easing: EASE_OUT }))
    }, [expanded, duration, progress])

    // Height is a layout prop, but an accordion has to push the content below it.
    const animatedStyle = useAnimatedStyle(() => ({
        height: contentHeight.get() * progress.get(),
    }))

    return (
        <Animated.View style={[animatedStyle, styles.hidden, style]}>
            <View
                style={styles.content}
                onLayout={(e) => {
                    contentHeight.set(e.nativeEvent.layout.height)
                }}
            >
                {children}
            </View>
        </Animated.View>
    )
}

const styles = StyleSheet.create({
    hidden: {
        overflow: "hidden",
    },
    content: {
        position: "absolute",
        width: "100%",
        paddingBottom: 20,
    },
})
