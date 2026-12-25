import { ReactNode, useCallback, useEffect, useRef } from "react"
import {
    KeyboardAvoidingView,
    KeyboardAvoidingViewProps,
    LayoutChangeEvent,
    LayoutRectangle,
    Platform,
    StyleProp,
    ViewStyle,
} from "react-native"
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated"
import { KEYBOARD_SPRING, subscribeToKeyboard } from "@/hooks/useKeyboardOffset"

type Props = {
    children: ReactNode
    style?: StyleProp<ViewStyle>
    /** Passed to KeyboardAvoidingView on Android; leave out when the window resize is enough. */
    androidBehavior?: KeyboardAvoidingViewProps["behavior"]
}

/**
 * KeyboardAvoidingView for sheets and modals: the same bottom padding, but it
 * grows together with the keyboard instead of after it. Screens use
 * KeyboardDock, which doesn't lay out a whole page on every frame.
 */
export default function KeyboardPadding({ androidBehavior, ...props }: Props) {
    if (Platform.OS !== "ios") return <KeyboardAvoidingView behavior={androidBehavior} {...props} />

    return <IosKeyboardPadding {...props} />
}

function IosKeyboardPadding({ children, style }: Omit<Props, "androidBehavior">) {
    const padding = useSharedValue(0)
    const frame = useRef<LayoutRectangle | null>(null)
    const keyboardY = useRef<number | null>(null)
    const target = useRef(0)

    const update = useCallback(() => {
        const next =
            frame.current && keyboardY.current !== null
                ? Math.max(frame.current.y + frame.current.height - keyboardY.current, 0)
                : 0
        if (next === target.current) return

        target.current = next
        padding.set(withSpring(next, KEYBOARD_SPRING))
    }, [padding])

    useEffect(
        () =>
            subscribeToKeyboard((screenY) => {
                keyboardY.current = screenY
                update()
            }),
        [update]
    )

    // A sheet can change height while the keyboard is up.
    const handleLayout = (event: LayoutChangeEvent) => {
        frame.current = event.nativeEvent.layout
        update()
    }

    const animatedStyle = useAnimatedStyle(() => ({ paddingBottom: padding.get() }))

    return (
        <Animated.View onLayout={handleLayout} style={[style, animatedStyle]}>
            {children}
        </Animated.View>
    )
}
