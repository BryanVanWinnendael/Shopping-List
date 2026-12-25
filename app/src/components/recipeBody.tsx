import { ReactNode, useEffect, useState } from "react"
import { View } from "react-native"
import Animated, { Easing, FadeIn, FadeInDown, FadeOut } from "react-native-reanimated"
import LoadError from "@/components/loadError"
import { RecipeBodySkeleton } from "@/components/recipeSkeleton"
import { AppErrorCode } from "@/lib/errors"
import { MOTION } from "@/theme/tokens"

const FADE_IN = FadeIn.duration(MOTION.enter)
const FADE_OUT = FadeOut.duration(MOTION.state)

const RISE = 12
const STAGGER_MS = 50

/** One part after the other, so the page fills from top to bottom. */
const riseIn = (index: number) =>
    FadeInDown.duration(MOTION.enter + 60)
        .delay(index * STAGGER_MS)
        .easing(Easing.bezier(0.23, 1, 0.32, 1))
        .withInitialValues({ opacity: 0, transform: [{ translateY: RISE }] })

/** Most recipes are there sooner than this. Then the grey shapes would only flash. */
const SKELETON_AFTER_MS = 180

type Props = {
    /** False while the page still opens: building this would take frames from it. */
    ready: boolean
    isLoaded: boolean
    /** Why the recipe couldn't be loaded. */
    error: AppErrorCode | null
    onRetry: () => void
    /** From top to bottom, starting with the chips. What isn't known yet is left empty. */
    sections: ReactNode[]
}

/** What is under the title of a recipe page. */
export default function RecipeBody({ ready, isLoaded, error, onRetry, sections }: Props) {
    if (!ready) return null

    return (
        <View>
            {sections.map(
                (section, index) =>
                    !!section && (
                        <Animated.View key={index} entering={riseIn(index)}>
                            {section}
                        </Animated.View>
                    )
            )}

            {!isLoaded &&
                (error ? (
                    <Animated.View entering={FADE_IN}>
                        <LoadError title="Couldn't load the recipe" error={error} onRetry={onRetry} />
                    </Animated.View>
                ) : (
                    <LateSkeleton chips={!sections[0]} />
                ))}
        </View>
    )
}

function LateSkeleton({ chips }: { chips: boolean }) {
    const [visible, setVisible] = useState(false)

    useEffect(() => {
        const timer = setTimeout(() => setVisible(true), SKELETON_AFTER_MS)
        return () => clearTimeout(timer)
    }, [])

    if (!visible) return null

    return (
        // Fades away while the recipe comes in over it.
        <Animated.View entering={FADE_IN} exiting={FADE_OUT}>
            <RecipeBodySkeleton chips={chips} />
        </Animated.View>
    )
}
