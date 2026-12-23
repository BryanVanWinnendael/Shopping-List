import { StyleSheet, Text, View } from "react-native"
import Animated, { FadeIn, FadeOut, LinearTransition } from "react-native-reanimated"
import { PressableScale } from "pressto"
import { Plus } from "lucide-react-native"
import LiquidGlassView from "@/components/native/liquidGlassView"
import useThemes from "@/hooks/themes/useThemes"
import { BORDER_RADIUS_FULL, DISPLAY_FONT, MOTION } from "@/lib/theme"
import { Suggestion } from "@/types/generated/models/suggestion"
import { SuggestionReason } from "@/types/generated/models/suggestion_reason"

export const SUGGESTION_PILL_HEIGHT = 38

const HINTS: Record<SuggestionReason, string> = {
    weekday: "You usually add this today",
    due: "It's about time for this again",
    often: "You add this often",
}

type Props = {
    suggestion: Suggestion
    onPress: (suggestion: Suggestion) => void
    /** Glass, for a pill over the list. */
    floating?: boolean
}

/** One tap adds the product. What belongs to today wears the accent. */
export default function SuggestionPill({ suggestion, onPress, floating }: Props) {
    const { vars } = useThemes()
    const isForToday = suggestion.reason !== "often"

    const content = (
        <>
            <Plus size={15} strokeWidth={2.8} color={vars.accentColor} />
            <Text
                numberOfLines={1}
                style={[styles.label, { color: isForToday && !floating ? vars.accentColor : vars.textColor }]}
            >
                {suggestion.product}
            </Text>
            {isForToday && floating ? <View style={[styles.dot, { backgroundColor: vars.accentColor }]} /> : null}
        </>
    )

    return (
        <Animated.View
            entering={FadeIn.duration(MOTION.enter)}
            exiting={FadeOut.duration(MOTION.press)}
            layout={LinearTransition.duration(MOTION.enter)}
        >
            <PressableScale
                onPress={() => onPress(suggestion)}
                hitSlop={{ top: 4, bottom: 4 }}
                accessibilityRole="button"
                accessibilityLabel={`Add ${suggestion.product}`}
                accessibilityHint={HINTS[suggestion.reason]}
            >
                {floating ? (
                    <LiquidGlassView style={styles.pill}>{content}</LiquidGlassView>
                ) : (
                    <View
                        style={[
                            styles.pill,
                            { backgroundColor: isForToday ? vars.accentSoftColor : vars.secondaryBackgroundColor },
                        ]}
                    >
                        {content}
                    </View>
                )}
            </PressableScale>
        </Animated.View>
    )
}

const styles = StyleSheet.create({
    pill: {
        height: SUGGESTION_PILL_HEIGHT,
        maxWidth: 220,
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        paddingLeft: 11,
        paddingRight: 14,
        borderRadius: BORDER_RADIUS_FULL,
    },
    label: {
        flexShrink: 1,
        fontFamily: DISPLAY_FONT,
        fontSize: 15,
        fontWeight: "600",
    },
    dot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        marginLeft: 2,
    },
})
