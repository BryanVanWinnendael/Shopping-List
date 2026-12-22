import { memo, RefObject } from "react"
import { FlatList, StyleSheet, Text, View } from "react-native"
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated"
import { Gesture, GestureDetector } from "react-native-gesture-handler"
import * as Haptics from "expo-haptics"
import { PressableScale } from "pressto"
import { scheduleOnRN } from "react-native-worklets"
import { Product as ProductType } from "@/types/list"
import CategoryIcon from "@/components/categoryIcon"
import { deleteProduct } from "@/hooks/products-list/useProductsList"
import useThemes from "@/hooks/themes/useThemes"
import { Pencil, Trash2 } from "lucide-react-native"
import CustomImage from "@/components/customImage"
import { RoundButton } from "@/components/ui"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_L, BORDER_RADIUS_M, DISPLAY_FONT, SPACING } from "@/lib/theme"

const SWIPE_DISTANCE = -140
const SWIPE_THRESHOLD = -20
const OVER_SWIPE_DISTANCE = 120
const ACTION_SIZE = 52
const ICON_SIZE = 22
const IMAGE_SIZE = 64

const PRESS_RESET_DURATION = 150

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1)
const SNAP_SPRING = { duration: 400, dampingRatio: 0.8 }

type Props = {
    product: ProductType
    scrollRef: RefObject<FlatList | null>
    openEditProductModal: (product: ProductType) => void
}

export default memo(Product)

function Product({ product, scrollRef, openEditProductModal }: Props) {
    const { vars, actions: themesActions } = useThemes()

    const offsetX = useSharedValue(0)
    const startX = useSharedValue(0)
    const triggeredHaptic = useSharedValue(false)

    const handleEditPress = () => {
        offsetX.set(
            withTiming(0, { duration: PRESS_RESET_DURATION }, (finished) => {
                if (finished) scheduleOnRN(openEditProductModal, product)
            })
        )
    }

    const panGesture = Gesture.Pan()
        .activeOffsetX([-10, 10])
        .failOffsetY([-10, 10])
        .onBegin(() => {
            startX.set(offsetX.get())
        })
        .onUpdate((e) => {
            const newX = startX.get() + e.translationX
            offsetX.set(Math.min(0, newX))

            // One haptic when the delete point is crossed (only scheduled on the crossing, not per frame).
            const passedDeletePoint = offsetX.get() < SWIPE_DISTANCE - OVER_SWIPE_DISTANCE
            if (passedDeletePoint !== triggeredHaptic.get()) {
                triggeredHaptic.set(passedDeletePoint)
                if (passedDeletePoint) scheduleOnRN(Haptics.impactAsync, Haptics.ImpactFeedbackStyle.Medium)
            }
        })
        .onEnd((e) => {
            if (offsetX.get() < SWIPE_DISTANCE - OVER_SWIPE_DISTANCE) {
                offsetX.set(
                    withTiming(-500, { duration: 180, easing: EASE_OUT }, (finished) => {
                        if (finished) scheduleOnRN(deleteProduct, product)
                    })
                )
                return
            }
            // Snap open or closed by distance or a flick, carrying the finger's velocity.
            const projected = offsetX.get() + e.velocityX * 0.1
            const target = Math.abs(projected - SWIPE_DISTANCE) < Math.abs(projected) ? SWIPE_DISTANCE : 0
            offsetX.set(withSpring(target, { ...SNAP_SPRING, velocity: e.velocityX }))
        })
        .simultaneousWithExternalGesture(scrollRef as any)

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: offsetX.get() }],
    }))

    // The actions stay hidden until the card starts moving, so they never peek out from under its shadow.
    const actionsStyle = useAnimatedStyle(() => ({
        opacity: offsetX.get() < SWIPE_THRESHOLD ? 1 : 0,
    }))

    // The delete pill stretches with an over-swipe and its icon slides to the leading edge past the delete point.
    const deleteBackgroundStyle = useAnimatedStyle(() => {
        const isVisible = offsetX.get() < SWIPE_THRESHOLD
        const passedDeletePoint = offsetX.get() < SWIPE_DISTANCE - OVER_SWIPE_DISTANCE

        const extraWidth = isVisible ? Math.max(0, -(offsetX.get() - SWIPE_DISTANCE)) : 0

        return {
            width: ACTION_SIZE + extraWidth,
            alignItems: passedDeletePoint ? "flex-start" : "center",
        }
    })

    return (
        <View style={styles.wrapper}>
            <Animated.View style={[styles.actions, actionsStyle]}>
                <RoundButton
                    Icon={Pencil}
                    label="Edit product"
                    onPress={handleEditPress}
                    tone="surface"
                    size={ACTION_SIZE}
                />

                <Animated.View
                    style={[styles.deleteBackground, { backgroundColor: vars.dangerSoftColor }, deleteBackgroundStyle]}
                >
                    <PressableScale
                        onPress={() => deleteProduct(product)}
                        accessibilityRole="button"
                        accessibilityLabel="Delete product"
                        style={styles.deleteButton}
                    >
                        <Trash2 size={ICON_SIZE} color={vars.dangerColor} strokeWidth={2.3} />
                    </PressableScale>
                </Animated.View>
            </Animated.View>

            <GestureDetector gesture={panGesture}>
                <Animated.View
                    style={[styles.card, { backgroundColor: vars.surfaceColor }, vars.cardShadow, animatedStyle]}
                >
                    {product.url ? (
                        <CustomImage
                            style={styles.productImage}
                            url={product.url}
                            height={IMAGE_SIZE}
                            width={IMAGE_SIZE}
                        />
                    ) : (
                        <CategoryIcon category={product.category} />
                    )}

                    <View style={styles.textContainer}>
                        <Text style={[styles.productName, { fontSize: vars.textSize, color: vars.textColor }]}>
                            {product.name}
                        </Text>

                        <Text
                            numberOfLines={1}
                            style={[
                                styles.addedBy,
                                { fontSize: vars.labelSize, color: themesActions.getLabelColor(product.user) },
                            ]}
                        >
                            added by {product.user}
                        </Text>
                    </View>
                </Animated.View>
            </GestureDetector>
        </View>
    )
}

const styles = StyleSheet.create({
    wrapper: {
        marginHorizontal: SPACING.l,
        marginVertical: 5,
    },
    card: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        paddingVertical: SPACING.m,
        paddingLeft: SPACING.m,
        paddingRight: SPACING.l,
        minHeight: 72,
        borderRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
    },
    productImage: {
        borderRadius: BORDER_RADIUS_M,
    },
    textContainer: {
        flex: 1,
        minWidth: 0,
        gap: 3,
    },
    productName: {
        fontFamily: DISPLAY_FONT,
        fontWeight: "600",
        flexWrap: "wrap",
    },
    addedBy: {
        fontWeight: "500",
    },
    actions: {
        ...StyleSheet.absoluteFill,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "flex-end",
        gap: SPACING.s,
        paddingRight: SPACING.xs,
    },
    deleteBackground: {
        height: ACTION_SIZE,
        borderRadius: BORDER_RADIUS_FULL,
        borderCurve: "continuous",
        justifyContent: "center",
    },
    deleteButton: {
        width: ACTION_SIZE,
        height: ACTION_SIZE,
        borderRadius: ACTION_SIZE / 2,
        justifyContent: "center",
        alignItems: "center",
    },
})
