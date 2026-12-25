import { useMemo, useState } from "react"
import { Share, StyleSheet, Text, View } from "react-native"
import { MONO_FONT } from "@/features/logs/components/logStyle"
import { RowPill } from "@/features/settings/components/row"
import { DisplayText } from "@/components/ui"
import useThemes from "@/theme/useThemes"
import { formatSize, prettyBody, readBody } from "@/features/logs/logView"
import { BORDER_RADIUS_M, SPACING } from "@/theme/tokens"

// Long texts are slow to draw, so they start short and stop somewhere.
const SHORT = 1200
const LONG = 40000

/** What was sent or received, formatted and easy to share. */
export default function LogBody({ title, compressed }: { title: string; compressed: string }) {
    const { vars } = useThemes()
    const [expanded, setExpanded] = useState(false)

    const raw = useMemo(() => readBody(compressed), [compressed])
    const text = useMemo(() => (raw ? prettyBody(raw) : ""), [raw])

    if (!raw) return null

    const limit = expanded ? LONG : SHORT
    const isCut = text.length > limit

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <DisplayText style={styles.title}>{title}</DisplayText>
                <Text style={[styles.size, { color: vars.secondaryTextColor }]}>{formatSize(raw.length)}</Text>
                <RowPill
                    label="Share"
                    accessibilityLabel={`Share ${title.toLowerCase()}`}
                    onPress={() => void Share.share({ message: text }).catch(() => {})}
                />
            </View>

            <View style={[styles.code, { backgroundColor: vars.surfaceColor }]}>
                <Text selectable style={[styles.codeText, { color: vars.textColor }]}>
                    {isCut ? `${text.slice(0, limit)}…` : text}
                </Text>

                {isCut && !expanded ? (
                    <View style={styles.more}>
                        <RowPill label="Show more" onPress={() => setExpanded(true)} />
                    </View>
                ) : isCut ? (
                    <Text style={[styles.size, { color: vars.secondaryTextColor }]}>Share it to see the rest.</Text>
                ) : null}
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        gap: SPACING.s,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.s,
    },
    title: {
        fontSize: 17,
    },
    size: {
        flex: 1,
        fontSize: 13,
    },
    code: {
        gap: SPACING.m,
        padding: SPACING.l,
        borderRadius: BORDER_RADIUS_M,
        borderCurve: "continuous",
    },
    codeText: {
        fontFamily: MONO_FONT,
        fontSize: 12,
        lineHeight: 18,
    },
    more: {
        flexDirection: "row",
    },
})
