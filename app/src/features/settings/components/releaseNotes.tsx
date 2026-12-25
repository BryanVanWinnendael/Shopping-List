import { Fragment, useState } from "react"
import { ScrollView, StyleSheet, Text, View } from "react-native"
import Animated, { Easing, FadeInDown } from "react-native-reanimated"
import Accordion, { AccordionHeader } from "@/components/accordion"
import Mascot from "@/components/mascot"
import { Card, DisplayText, RowDivider, SectionTitle, TintBadge } from "@/components/ui"
import useThemes from "@/theme/useThemes"
import {
    formatReleaseDate,
    formatVersion,
    getNoteIcon,
    NOTE_TYPES,
    Release,
    ReleaseNote,
    releases,
} from "@/features/settings/releaseNotes"
import { BORDER_RADIUS_FULL, DISPLAY_FONT, SPACING } from "@/theme/tokens"

const HIGHLIGHT_BADGE = 40
const NOTE_BADGE = 26

// The features come in one after the other while the card slides up.
const ENTER_DELAY = 160
const ENTER_STEP = 45
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1)

/** The newest release in full, with the older ones folded into one list below it. */
export default function ReleaseNotes() {
    const [latest, ...older] = releases

    return (
        <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
        >
            <LatestRelease release={latest} />

            <SectionTitle style={styles.olderTitle}>Earlier updates</SectionTitle>

            <Card style={styles.list}>
                {older.map((release, index) => (
                    <Fragment key={release.date}>
                        {index > 0 && <RowDivider />}
                        <OlderRelease release={release} />
                    </Fragment>
                ))}
            </Card>
        </ScrollView>
    )
}

function LatestRelease({ release }: { release: Release }) {
    const { vars } = useThemes()

    return (
        <>
            <Card tint="mint" style={styles.hero}>
                <View style={styles.heroText}>
                    <View style={[styles.latestPill, { backgroundColor: vars.surfaceColor }]}>
                        <Text style={[styles.latestLabel, { color: vars.textColor }]}>Latest</Text>
                    </View>

                    <DisplayText style={styles.headline}>{release.headline}</DisplayText>
                    <Text style={[styles.heroMeta, { color: vars.tertiaryTextColor }]}>{getMeta(release)}</Text>
                </View>

                <Mascot mood="cheer" size={92} />
            </Card>

            <Card style={styles.list}>
                {release.notes.map((note, index) => (
                    <Animated.View
                        key={note.text}
                        entering={FadeInDown.delay(ENTER_DELAY + index * ENTER_STEP)
                            .duration(360)
                            .easing(EASE_OUT)}
                    >
                        {index > 0 && <RowDivider inset={HIGHLIGHT_BADGE + SPACING.m} />}
                        <Highlight note={note} />
                    </Animated.View>
                ))}
            </Card>
        </>
    )
}

function Highlight({ note }: { note: ReleaseNote }) {
    const { vars } = useThemes()
    const { label, tint } = NOTE_TYPES[note.type]

    return (
        <View accessible accessibilityLabel={describe(note)} style={styles.highlight}>
            <TintBadge Icon={getNoteIcon(note)} tint={tint} size={HIGHLIGHT_BADGE} />

            <View style={styles.highlightText}>
                <DisplayText style={styles.highlightTitle}>{note.title ?? label}</DisplayText>
                <Text style={[styles.highlightBody, { color: vars.secondaryTextColor }]}>{note.text}</Text>
            </View>
        </View>
    )
}

function OlderRelease({ release }: { release: Release }) {
    const { vars } = useThemes()
    const [expanded, setExpanded] = useState(false)

    return (
        <View style={styles.release}>
            <AccordionHeader
                title={release.headline}
                subtitle={
                    <Text style={[styles.releaseMeta, { color: vars.secondaryTextColor }]}>{getMeta(release)}</Text>
                }
                expanded={expanded}
                onPress={() => setExpanded((current) => !current)}
            />

            <Accordion expanded={expanded} contentStyle={styles.notes}>
                {release.notes.map((note) => (
                    <View key={note.text} accessible accessibilityLabel={describe(note)} style={styles.note}>
                        <TintBadge Icon={getNoteIcon(note)} tint={NOTE_TYPES[note.type].tint} size={NOTE_BADGE} />
                        <Text style={[styles.noteText, { color: vars.textColor }]}>{note.text}</Text>
                    </View>
                ))}
            </Accordion>
        </View>
    )
}

const getMeta = ({ version, date }: Release) =>
    [version && `Version ${formatVersion(version)}`, formatReleaseDate(date)].filter(Boolean).join(" · ")

/** The badge shows by color and icon what kind of note it is; VoiceOver says it. */
const describe = ({ type, title, text }: ReleaseNote) =>
    `${NOTE_TYPES[type].label}: ${title ? `${title}. ` : ""}${text}`

const styles = StyleSheet.create({
    // Out to the edges of the dialog, so the card shadows aren't cut off.
    scrollView: {
        flexGrow: 0,
        flexShrink: 1,
        marginTop: SPACING.m,
        marginHorizontal: -SPACING.xl,
    },
    content: {
        paddingHorizontal: SPACING.l,
        paddingTop: SPACING.xs,
        paddingBottom: SPACING.m,
        gap: SPACING.m,
    },
    hero: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.s,
    },
    heroText: {
        flex: 1,
        alignItems: "flex-start",
    },
    latestPill: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: BORDER_RADIUS_FULL,
    },
    latestLabel: {
        fontFamily: DISPLAY_FONT,
        fontSize: 13,
        fontWeight: "700",
    },
    headline: {
        marginTop: SPACING.s,
        fontSize: 22,
        lineHeight: 26,
        letterSpacing: -0.3,
    },
    heroMeta: {
        marginTop: SPACING.xs,
        fontSize: 13,
    },
    list: {
        paddingVertical: SPACING.xs,
        paddingHorizontal: SPACING.l,
    },
    highlight: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        paddingVertical: SPACING.m,
    },
    highlightText: {
        flex: 1,
    },
    highlightTitle: {
        fontSize: 16,
    },
    highlightBody: {
        marginTop: 2,
        fontSize: 14,
        lineHeight: 19,
    },
    olderTitle: {
        marginTop: SPACING.m,
        marginBottom: 0,
    },
    release: {
        paddingVertical: SPACING.m,
    },
    releaseMeta: {
        fontSize: 13,
    },
    notes: {
        gap: SPACING.m,
        paddingTop: SPACING.m,
        paddingBottom: SPACING.xs,
    },
    note: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: SPACING.m,
    },
    noteText: {
        flex: 1,
        paddingTop: 2,
        fontSize: 15,
        lineHeight: 21,
    },
})
