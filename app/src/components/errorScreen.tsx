import { useEffect } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"
import { ErrorBoundaryProps } from "expo-router"
import { MascotArt } from "@/components/mascotArt"
import { reportError } from "@/lib/crashReports"
import { BORDER_RADIUS_FULL, DISPLAY_FONT, SHEET_CTA_HEIGHT, SPACING } from "@/theme/tokens"
import useThemes from "@/theme/useThemes"

/**
 * In place of a screen that couldn't be drawn, so the app stays open. It also stands in for the whole app, where
 * nothing around it works anymore: that's why it only uses the simplest parts.
 */
export default function ErrorScreen({ error, retry }: ErrorBoundaryProps) {
    const { vars } = useThemes()

    useEffect(() => {
        void reportError(error, "Screen couldn't be shown")
    }, [error])

    return (
        <View style={[styles.screen, { backgroundColor: vars.backgroundColor }]}>
            <MascotArt mood="sad" size={120} />

            <Text accessibilityRole="header" style={[styles.title, { color: vars.textColor }]}>
                Something went wrong
            </Text>
            <Text style={[styles.body, { color: vars.secondaryTextColor }]}>
                This screen couldn't be shown. Try again, or restart the app if it keeps happening.
            </Text>
            <Text selectable numberOfLines={3} style={[styles.detail, { color: vars.secondaryTextColor }]}>
                {error.message}
            </Text>

            <Pressable
                onPress={() => void retry()}
                accessibilityRole="button"
                style={({ pressed }) => [
                    styles.button,
                    { backgroundColor: vars.accentColor, opacity: pressed ? 0.6 : 1 },
                ]}
            >
                <Text style={[styles.buttonText, { color: vars.onAccentColor }]}>Try again</Text>
            </Pressable>
        </View>
    )
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: SPACING.xl,
    },
    title: {
        marginTop: SPACING.xl,
        fontFamily: DISPLAY_FONT,
        fontSize: 24,
        fontWeight: "800",
        textAlign: "center",
    },
    body: {
        marginTop: SPACING.s,
        maxWidth: 300,
        fontSize: 16,
        lineHeight: 22,
        textAlign: "center",
    },
    detail: {
        marginTop: SPACING.m,
        fontSize: 13,
        textAlign: "center",
    },
    button: {
        minHeight: SHEET_CTA_HEIGHT,
        justifyContent: "center",
        marginTop: SPACING.xl,
        paddingHorizontal: SPACING.xxl,
        borderRadius: BORDER_RADIUS_FULL,
    },
    buttonText: {
        fontFamily: DISPLAY_FONT,
        fontSize: 17,
        fontWeight: "700",
    },
})
