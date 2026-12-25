import { ReactNode } from "react"
import { StyleSheet, View } from "react-native"
import Animated, { FadeIn } from "react-native-reanimated"
import LoadError from "@/components/loadError"
import Skeleton from "@/components/skeleton"
import { AppErrorCode } from "@/lib/errors"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_L, MOTION, SPACING } from "@/theme/tokens"

const FADE_IN = FadeIn.duration(MOTION.enter)

type Props = {
    /** False while the page still opens: building this would take frames from it. */
    ready: boolean
    /** Why the recipe couldn't be loaded. */
    error: AppErrorCode | null
    onRetry: () => void
    /** Empty until the recipe is loaded. */
    children: ReactNode
}

/** What is under the title of a recipe page. */
export default function RecipeBody({ ready, error, onRetry, children }: Props) {
    if (!ready) return null
    if (children) return <Animated.View entering={FADE_IN}>{children}</Animated.View>
    if (error) {
        return (
            <Animated.View entering={FADE_IN}>
                <LoadError title="Couldn't load the recipe" error={error} onRetry={onRetry} />
            </Animated.View>
        )
    }

    return (
        <Animated.View entering={FADE_IN}>
            <View style={styles.meta}>
                <Skeleton delay={60} style={styles.pill} />
                <Skeleton delay={120} style={styles.pill} />
            </View>
            <Skeleton delay={180} style={styles.card} />
        </Animated.View>
    )
}

const styles = StyleSheet.create({
    meta: {
        flexDirection: "row",
        gap: SPACING.s,
        marginBottom: SPACING.xl,
    },
    pill: {
        width: 90,
        height: 32,
        borderRadius: BORDER_RADIUS_FULL,
    },
    card: {
        height: 220,
        borderRadius: BORDER_RADIUS_L,
        borderCurve: "continuous",
    },
})
