import { useCallback, useState } from "react"
import { StyleSheet, View } from "react-native"
import Animated, {
    Easing,
    useAnimatedScrollHandler,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from "react-native-reanimated"
import ProductList from "@/features/shopping-list/components/productList"
import EditProductModal from "@/features/shopping-list/components/editProductModal"
import ProductInput from "@/features/shopping-list/components/productInput"
import { Product } from "@/features/shopping-list/types"
import KeyboardDock from "@/components/keyboardDock"
import { useModalState } from "@/hooks/useModalState"
import useThemes from "@/theme/useThemes"
import { useLoadSuggestions } from "@/features/suggestions/useSuggestions"

const SCROLL_THRESHOLD = 3
const SHRUNK_SCALE = 0.82
const FULL_SCALE = 1

const SCALE_ANIMATION = {
    duration: 220,
    easing: Easing.bezier(0.23, 1, 0.32, 1),
}

export default function ShoppingListScreen() {
    const { vars } = useThemes()
    const [edited, setEdited] = useState<Product | null>(null)
    const editor = useModalState()
    useLoadSuggestions()

    const inputScale = useSharedValue(FULL_SCALE)
    const isShrunk = useSharedValue(false)
    const isInputFocused = useSharedValue(false)
    const previousScrollY = useSharedValue(0)

    const inputAnimatedStyle = useAnimatedStyle(() => ({
        transform: [{ scale: inputScale.get() }],
    }))

    const handleInputFocus = useCallback(() => {
        isInputFocused.set(true)
        isShrunk.set(false)
        inputScale.set(withTiming(FULL_SCALE, SCALE_ANIMATION))
    }, [inputScale, isShrunk, isInputFocused])

    const handleInputBlur = useCallback(() => {
        isInputFocused.set(false)
    }, [isInputFocused])

    // Runs on the UI thread, and only starts an animation when the scroll
    // direction flips, instead of restarting one on every scroll event.
    const handleScroll = useAnimatedScrollHandler((event) => {
        // Clamp first, so iOS rubber-banding (negative offsets) doesn't skew the delta.
        const currentScrollY = Math.max(0, event.contentOffset.y)
        const scrollDelta = currentScrollY - previousScrollY.get()

        previousScrollY.set(currentScrollY)

        // Keep the input full-size while typing.
        if (isInputFocused.get()) return

        const shrink = scrollDelta > SCROLL_THRESHOLD ? true : scrollDelta < -SCROLL_THRESHOLD ? false : null
        if (shrink === null || shrink === isShrunk.get()) return

        isShrunk.set(shrink)
        inputScale.set(withTiming(shrink ? SHRUNK_SCALE : FULL_SCALE, SCALE_ANIMATION))
    })

    const { open } = editor
    const edit = useCallback(
        (product: Product) => {
            setEdited(product)
            open()
        },
        [open]
    )

    return (
        <>
            <View style={[styles.container, { backgroundColor: vars.backgroundColor }]}>
                <ProductList onEdit={edit} onScroll={handleScroll} />

                <KeyboardDock style={styles.inputOverlay}>
                    <Animated.View style={[styles.animatedInput, inputAnimatedStyle]}>
                        <ProductInput onFocus={handleInputFocus} onBlur={handleInputBlur} />
                    </Animated.View>
                </KeyboardDock>
            </View>

            <EditProductModal product={edited} visible={editor.visible} onClose={editor.close} />
        </>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        position: "relative",
    },
    inputOverlay: {
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        justifyContent: "flex-end",
    },
    animatedInput: {
        transformOrigin: "bottom",
    },
})
