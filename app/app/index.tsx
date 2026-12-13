import { useCallback } from "react"
import { StyleSheet, View } from "react-native"
import Animated, {
    Easing,
    useAnimatedScrollHandler,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from "react-native-reanimated"
import List from "@/components/products-list/list"
import BottomSheet from "@/components/products-list/products-search/bottomSheet"
import { Modal } from "@/components/inputs/update/modal"
import ProductInput from "@/components/inputs/productInput"
import { useUpdateProduct } from "@/hooks/products-list/useUpdateProduct"
import { useUpdateProductModal } from "@/hooks/products-list/useUpdateProductModal"
import { useProductsSearchList } from "@/hooks/products-search/useProductsSearchList"
import useThemes from "@/hooks/themes/useThemes"

const SCROLL_THRESHOLD = 3
const SHRUNK_SCALE = 0.82
const FULL_SCALE = 1

const SCALE_ANIMATION = {
    duration: 220,
    easing: Easing.bezier(0.23, 1, 0.32, 1),
}

export default function Index() {
    const { vars } = useThemes()
    const { actions: editItemActions, states: editItemStates } = useUpdateProduct()
    const { actions: editModalActions, states: editModalStates } = useUpdateProductModal()
    const { actions: productsSearchActions, states: productsSearchStates } = useProductsSearchList()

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

    const closeUpdateModal = useCallback(() => {
        editItemActions.reset()
        editModalActions.close()
    }, [editItemActions, editModalActions])

    const updateProduct = useCallback(async () => {
        await editItemActions.updateProduct()
        editModalActions.close()
    }, [editItemActions, editModalActions])

    return (
        <>
            <View style={[styles.container, { backgroundColor: vars.backgroundColor }]}>
                <List
                    setProduct={editItemActions.setProduct}
                    openEditModal={editModalActions.open}
                    openSearchProductsBottomSheet={productsSearchActions.open}
                    setQuery={productsSearchActions.setQuery}
                    searchProduct={productsSearchActions.searchProduct}
                    onScroll={handleScroll}
                />

                <View pointerEvents="box-none" style={styles.inputOverlay}>
                    <Animated.View style={[styles.animatedInput, inputAnimatedStyle]}>
                        <ProductInput onFocus={handleInputFocus} onBlur={handleInputBlur} />
                    </Animated.View>
                </View>

                <BottomSheet onClose={productsSearchActions.close} sheetRef={productsSearchStates.bottomSheetRef} />
            </View>

            <Modal
                closeUpdateModal={closeUpdateModal}
                product={editItemStates.product}
                name={editItemStates.name}
                updateName={editItemActions.updateProductPreview}
                updateProduct={updateProduct}
                isOpen={editModalStates.visible}
            />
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
