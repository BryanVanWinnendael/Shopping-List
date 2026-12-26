import { useCallback, useEffect, useRef } from "react"
import { FlatList, ListRenderItemInfo, StyleSheet, Text, useWindowDimensions, View } from "react-native"
import { useKeepAwake } from "expo-keep-awake"
import { GestureHandlerRootView } from "react-native-gesture-handler"
import Animated, {
    Extrapolation,
    interpolate,
    useAnimatedScrollHandler,
    useAnimatedStyle,
    useReducedMotion,
    useSharedValue,
} from "react-native-reanimated"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { scheduleOnRN } from "react-native-worklets"
import { ArrowLeft, ArrowRight, Check, ShoppingBasket, X } from "lucide-react-native"
import { DisplayText, PillButton, RoundButton } from "@/components/ui"
import FinishedPage from "@/features/cooking/components/finishedPage"
import IngredientsModal from "@/features/cooking/components/ingredientsModal"
import RunningTimers from "@/features/cooking/components/runningTimers"
import StepPage from "@/features/cooking/components/stepPage"
import { CookingRecipe } from "@/features/cooking/types"
import { useTimersStore } from "@/features/cooking/useTimersStore"
import { useModalState } from "@/hooks/useModalState"
import { BORDER_RADIUS_FULL, SHEET_CTA_HEIGHT, SPACING } from "@/theme/tokens"
import useThemes from "@/theme/useThemes"

type Props = {
    recipe: CookingRecipe
    /** The step it shows, counted from 0. The page after the last step says that dinner is ready. */
    page: number
    setPage: (page: number) => void
    onClose: () => void
    onFinish: () => void
}

/** One big step at a time, with timers, while the screen stays on. */
export default function CookingMode({ recipe, page, setPage, onClose, onFinish }: Props) {
    useKeepAwake()

    const { vars } = useThemes()
    const { width } = useWindowDimensions()
    const insets = useSafeAreaInsets()
    const reduceMotion = useReducedMotion()
    const ingredients = useModalState()

    const { steps, title } = recipe
    const isFinished = page >= steps.length

    // The recipe can be shorter than last time.
    const firstPage = useRef(Math.min(page, steps.length)).current
    const listRef = useRef<FlatList<string | null>>(null)
    const scrollX = useSharedValue(firstPage * width)
    const shownPage = useSharedValue(firstPage)
    const isSwiping = useSharedValue(false)

    useEffect(() => () => useTimersStore.getState().clearDone(), [])

    const goTo = (wanted: number) => {
        // A timer can be of a step that the recipe no longer has.
        const next = Math.min(Math.max(wanted, 0), steps.length)
        // The page counts at once, so quick taps don't have to wait for the scrolling.
        isSwiping.set(false)
        shownPage.set(next)
        setPage(next)
        listRef.current?.scrollToIndex({ index: next, animated: !reduceMotion })
    }

    const handleScroll = useAnimatedScrollHandler({
        onBeginDrag: () => {
            isSwiping.set(true)
        },
        onScroll: ({ contentOffset }) => {
            scrollX.set(contentOffset.x)
            if (!isSwiping.get()) return

            const next = Math.min(steps.length, Math.max(0, Math.round(contentOffset.x / width)))
            if (next === shownPage.get()) return
            shownPage.set(next)
            scheduleOnRN(setPage, next)
        },
    })

    const progressStyle = useAnimatedStyle(() => ({
        transform: [
            {
                scaleX: interpolate(
                    scrollX.get(),
                    [0, Math.max(1, steps.length - 1) * width],
                    [1 / steps.length, 1],
                    Extrapolation.CLAMP
                ),
            },
        ],
    }))

    const renderPage = useCallback(
        ({ item, index }: ListRenderItemInfo<string | null>) =>
            item === null ? (
                <FinishedPage title={title} width={width} />
            ) : (
                <StepPage recipe={title} text={item} step={index} width={width} />
            ),
        [title, width]
    )

    return (
        <GestureHandlerRootView
            style={[
                styles.screen,
                {
                    backgroundColor: vars.backgroundColor,
                    paddingTop: insets.top + SPACING.s,
                    paddingBottom: Math.max(insets.bottom, SPACING.l),
                },
            ]}
        >
            <View style={styles.header}>
                <RoundButton Icon={X} label="Stop cooking" onPress={onClose} />

                <View style={styles.titles}>
                    <DisplayText numberOfLines={1} style={styles.count}>
                        {isFinished ? "All done" : `Step ${page + 1} of ${steps.length}`}
                    </DisplayText>
                    <Text numberOfLines={1} style={[styles.title, { color: vars.secondaryTextColor }]}>
                        {title}
                    </Text>
                </View>

                {recipe.ingredients.length > 0 ? (
                    <RoundButton Icon={ShoppingBasket} label="Show ingredients" onPress={ingredients.open} />
                ) : (
                    <View style={styles.noButton} />
                )}
            </View>

            <View style={[styles.track, { backgroundColor: vars.secondaryBackgroundColor }]}>
                <Animated.View style={[styles.progress, { backgroundColor: vars.accentColor }, progressStyle]} />
            </View>

            <Animated.FlatList
                ref={listRef}
                data={[...steps, null]}
                renderItem={renderPage}
                keyExtractor={(_, index) => String(index)}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                initialScrollIndex={firstPage}
                getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
                initialNumToRender={1}
                windowSize={3}
                onScroll={handleScroll}
                scrollEventThrottle={16}
                style={styles.pages}
            />

            <RunningTimers recipe={title} currentStep={page} onPress={goTo} />

            <View style={styles.buttons}>
                {page > 0 && (
                    <RoundButton
                        Icon={ArrowLeft}
                        label="Previous step"
                        size={SHEET_CTA_HEIGHT}
                        onPress={() => goTo(page - 1)}
                    />
                )}
                <PillButton
                    label={isFinished ? "Close" : page === steps.length - 1 ? "Finish" : "Next step"}
                    Icon={isFinished ? undefined : page === steps.length - 1 ? Check : ArrowRight}
                    onPress={isFinished ? onFinish : () => goTo(page + 1)}
                    style={styles.next}
                />
            </View>

            <IngredientsModal
                ingredients={recipe.ingredients}
                visible={ingredients.visible}
                onClose={ingredients.close}
            />
        </GestureHandlerRootView>
    )
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        paddingHorizontal: SPACING.l,
    },
    titles: {
        flex: 1,
        alignItems: "center",
    },
    count: {
        fontSize: 18,
        fontWeight: "800",
        fontVariant: ["tabular-nums"],
    },
    title: {
        fontSize: 14,
    },
    noButton: {
        width: 44,
    },
    track: {
        height: 6,
        marginTop: SPACING.l,
        marginHorizontal: SPACING.xl,
        borderRadius: BORDER_RADIUS_FULL,
        overflow: "hidden",
    },
    progress: {
        height: "100%",
        borderRadius: BORDER_RADIUS_FULL,
        transformOrigin: "left",
    },
    pages: {
        flex: 1,
    },
    buttons: {
        flexDirection: "row",
        gap: SPACING.m,
        paddingTop: SPACING.m,
        paddingHorizontal: SPACING.xl,
    },
    next: {
        flex: 1,
    },
})
