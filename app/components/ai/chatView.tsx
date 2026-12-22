import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
    ActivityIndicator,
    FlatList,
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native"
import { useGlobalSearchParams } from "expo-router"
import { ArrowUp, RotateCcw } from "lucide-react-native"
import LiquidGlassView from "@/components/native/liquidGlassView"
import { PressableScale } from "pressto"
import Markdown from "react-native-markdown-display"
import Mascot, { MascotArt, MascotMood } from "@/components/mascot"
import { Chip, DisplayText } from "@/components/ui"
import useThemes from "@/hooks/themes/useThemes"
import { getAiContext } from "@/lib/ai/context"
import { chat } from "@/lib/ai/chat"
import { getCapabilitiesReply, isCapabilitiesQuestion } from "@/lib/ai/capabilities"
import { formatTokens, loadTokenUsage, useTokenUsage } from "@/lib/ai/usage"
import { CloudError } from "@/lib/ai/fallbackChat"
import {
    BAR_FONT_SIZE,
    BAR_PADDING_H,
    BORDER_RADIUS_FULL,
    BORDER_RADIUS_S,
    COMPOSER_MIN_HEIGHT,
    COMPOSER_SEND_SIZE,
    DISPLAY_FONT,
    DOCK_BOTTOM,
    SPACING,
} from "@/lib/theme"
import { AIProvider } from "@/types/ai"

// Bubble corners: soft everywhere except the small "tail" corner nearest the speaker.
const BUBBLE_RADIUS = 22
const BUBBLE_TAIL_RADIUS = 8

// How long the header mascot looks sad after a message fails.
const SAD_DURATION = 2500

// Starter prompts on the welcome state. They go through the same send path as
// typed messages; "What can you do?" gets the curated capabilities reply.
const getSuggestions = (pathname: string) => [
    "What can you do?",
    "What's on my list?",
    RECIPE_DETAIL_REGEX.test(pathname) ? "Add everything to my list" : "Ideas for dinner tonight",
]

type Props = {
    pathname: string
    provider: AIProvider
}

type Message = {
    id: string
    role: "assistant" | "user"
    content: string
    failed?: boolean
    error?: string
}

const friendlyError = (error: unknown) => {
    if (error instanceof CloudError) {
        const name = error.target.provider.name

        if (error.status === 401 || error.status === 403) {
            return `${name} rejected the API key. Check it in Settings.`
        }

        if (error.status === 402) {
            return `${name} is out of credit. It will try the next provider.`
        }

        if (error.status === 429) {
            return `${name} is rate limited. Wait a moment and resend.`
        }

        return `${name} failed (${error.status}). Resend to try again.`
    }

    if (error instanceof Error && error.message === "No cloud AI provider is configured") {
        return "No cloud key set. Add one in Settings under AI Assistant."
    }

    return "Couldn't reach the AI. Resend to try again."
}

const PAGE_TITLES: Record<string, string> = {
    "/": "Shopping List",
    "/recipes": "Recipes",
    "/online-recipes": "Online Recipes",
    "/searchProducts": "Search Products",
    "/weekly": "Weekly List",
    "/weeklyCategories": "Weekly Categories",
    "/settings": "Settings",
}

const RECIPE_DETAIL_REGEX = /^\/recipes\/[^/]+$/

const PROVIDER_LABELS: Record<AIProvider, string> = {
    cloud: "Cloud AI",
    "built-in": "Built-in AI",
    disabled: "AI",
}

function getPageTitle(pathname: string, recipeTitle?: string) {
    if (RECIPE_DETAIL_REGEX.test(pathname)) {
        return recipeTitle || "Recipe details"
    }

    if (pathname === "/online-recipes/details") {
        return "Online recipe details"
    }

    return PAGE_TITLES[pathname] ?? "Current page"
}

const MessageBubble = memo(function MessageBubble({
    message,
    onResend,
}: {
    message: Message
    onResend: (id: string, content: string) => void
}) {
    const { vars } = useThemes()
    const mine = message.role === "user"

    const markdownStyles = useMemo(
        () => ({
            body: { ...styles.messageText, color: vars.textColor },
            strong: { fontWeight: "700" as const, color: vars.textColor },
            em: { fontStyle: "italic" as const, color: vars.textColor },
            bullet_list: styles.markdownList,
            ordered_list: styles.markdownList,
            list_item: styles.markdownListItem,
            code_inline: {
                backgroundColor: vars.secondaryBackgroundColor,
                borderRadius: 6,
                paddingHorizontal: 4,
            },
            code_block: {
                backgroundColor: vars.secondaryBackgroundColor,
                borderRadius: BORDER_RADIUS_S,
                padding: 10,
            },
            link: { color: vars.accentColor },
        }),
        [vars.textColor, vars.secondaryBackgroundColor, vars.accentColor]
    )

    return (
        <View style={[styles.messageWrap, mine ? styles.messageMine : styles.messageTheirs]}>
            <View
                style={[
                    styles.message,
                    mine
                        ? [styles.messageMine, styles.bubbleMine, { backgroundColor: vars.accentColor }]
                        : [
                              styles.messageTheirs,
                              styles.bubbleTheirs,
                              { backgroundColor: vars.surfaceColor },
                              vars.cardShadow,
                          ],
                ]}
            >
                {mine ? (
                    <Text style={[styles.messageText, { color: vars.onAccentColor }]}>{message.content}</Text>
                ) : (
                    <Markdown style={markdownStyles}>{message.content}</Markdown>
                )}
            </View>

            {mine && message.failed && (
                <>
                    {!!message.error && (
                        <Text style={[styles.errorText, { color: vars.dangerColor }]}>{message.error}</Text>
                    )}
                    <PressableScale
                        onPress={() => onResend(message.id, message.content)}
                        accessibilityRole="button"
                        accessibilityLabel="Resend message"
                        style={[styles.resend, { backgroundColor: vars.accentSoftColor }]}
                    >
                        <RotateCcw size={13} color={vars.accentColor} strokeWidth={2.4} />
                        <Text style={[styles.resendText, { color: vars.accentColor }]}>Tap to resend</Text>
                    </PressableScale>
                </>
            )}
        </View>
    )
})

export default function ChatView({ pathname, provider }: Props) {
    const { vars, appearance } = useThemes()

    const { title } = useGlobalSearchParams<{ title?: string }>()
    const recipeTitle = Array.isArray(title) ? title[0] : title

    const [messages, setMessages] = useState<Message[]>([])
    const [input, setInput] = useState("")
    const [sending, setSending] = useState(false)
    const [downloadProgress, setDownloadProgress] = useState<number | null>(null)
    const [stage, setStage] = useState<string | null>(null)

    const listRef = useRef<FlatList<Message>>(null)
    const idCounter = useRef(0)
    const messagesRef = useRef<Message[]>([])
    const sendingRef = useRef(false)

    messagesRef.current = messages
    sendingRef.current = sending

    const pageTitle = useMemo(() => getPageTitle(pathname, recipeTitle), [pathname, recipeTitle])
    const canSend = !!input.trim() && !sending

    const { totalTokens, window } = useTokenUsage()
    const usageSummary = window
        ? `${formatTokens(Math.max(0, window.limit - window.remaining))}/${formatTokens(window.limit)}`
        : totalTokens > 0
          ? `${formatTokens(totalTokens)} lifetime`
          : ""

    // Counter-based ids can't collide the way Date.now() can for two messages in the same millisecond.
    const createId = (prefix: string) => `${prefix}-${++idCounter.current}`

    useEffect(() => {
        setMessages([
            {
                id: `welcome-${pathname}-${recipeTitle ?? ""}`,
                role: "assistant",
                content: `I can help with ${pageTitle}. What would you like to do?`,
            },
        ])
        setInput("")
    }, [pathname, pageTitle, recipeTitle])

    useEffect(() => {
        loadTokenUsage()
    }, [])

    // Scroll to the newest message, and to the thinking indicator when it appears.
    useEffect(() => {
        if (!messages.length) return

        requestAnimationFrame(() => {
            listRef.current?.scrollToEnd({ animated: true })
        })
    }, [messages.length, sending])

    const sendContent = useCallback(
        async (content: string, retryId?: string) => {
            if (!content || sendingRef.current) return

            const messageId = retryId ?? createId("user")

            if (retryId) {
                setMessages((current) =>
                    current.map((message) =>
                        message.id === retryId ? { ...message, failed: false, error: undefined } : message
                    )
                )
            } else {
                setInput("")
                setMessages((current) => [...current, { id: messageId, role: "user", content }])
            }

            // Capability questions get the curated list instantly, no model call.
            if (!retryId && isCapabilitiesQuestion(content)) {
                setMessages((current) => [
                    ...current,
                    { id: createId("assistant"), role: "assistant", content: getCapabilitiesReply(pageTitle) },
                ])
                return
            }

            // The failed message is already in history on retry; only append on first send.
            const history = retryId
                ? [...messagesRef.current]
                : [...messagesRef.current, { id: messageId, role: "user" as const, content }]

            setSending(true)
            setStage("Thinking…")
            setDownloadProgress(null)

            // Read the context when the user sends, so it contains the latest app data.
            const context = getAiContext(pathname)

            try {
                const reply = await chat({
                    page: pageTitle,
                    pathname,
                    messages: history,
                    context,
                    provider,
                    onDownloadProgress: setDownloadProgress,
                    onStage: setStage,
                })

                setMessages((current) => [
                    ...current,
                    {
                        id: createId("assistant"),
                        role: "assistant",
                        content: reply || "I couldn't generate a response.",
                    },
                ])
            } catch (error) {
                console.error("AI chat failed:", error)

                setMessages((current) =>
                    current.map((message) =>
                        message.id === messageId ? { ...message, failed: true, error: friendlyError(error) } : message
                    )
                )
            } finally {
                setSending(false)
                setDownloadProgress(null)
                setStage(null)
            }
        },
        [pageTitle, pathname, provider]
    )

    const send = async () => {
        await sendContent(input.trim())
    }

    const resend = useCallback((id: string, content: string) => sendContent(content, id), [sendContent])

    // Only the welcome message so far: show the welcome state instead of a lone bubble.
    const isWelcome = messages.length === 1 && messages[0].id.startsWith("welcome-") && !sending
    const suggestions = useMemo(() => getSuggestions(pathname), [pathname])

    // The mascot looks sad for a moment when a message fails.
    const failedId = messages.length
        ? messages[messages.length - 1].failed
            ? messages[messages.length - 1].id
            : null
        : null
    const [sad, setSad] = useState(false)

    useEffect(() => {
        if (!failedId) {
            setSad(false)
            return
        }

        setSad(true)
        const timer = setTimeout(() => setSad(false), SAD_DURATION)
        return () => clearTimeout(timer)
    }, [failedId])

    const mascotMood: MascotMood = sending ? "thinking" : sad ? "sad" : isWelcome ? "wave" : "calm"

    const renderItem = useCallback(
        ({ item }: { item: Message }) => <MessageBubble message={item} onResend={resend} />,
        [resend]
    )

    return (
        <View style={styles.container}>
            <View style={[styles.header, { backgroundColor: vars.backgroundColor }]}>
                <Mascot mood={mascotMood} size={56} ground={false} />

                <View style={styles.titleGroup}>
                    <Text accessibilityRole="header" style={[styles.title, { color: vars.textColor }]}>
                        Assistant
                    </Text>
                    <Text style={[styles.context, { color: vars.secondaryTextColor }]} numberOfLines={1}>
                        {PROVIDER_LABELS[provider]}
                        {usageSummary ? ` · ${usageSummary}` : ""}
                    </Text>
                </View>
            </View>

            <KeyboardAvoidingView
                style={styles.keyboard}
                behavior={Platform.OS === "ios" ? "padding" : undefined}
                keyboardVerticalOffset={0}
            >
                <FlatList
                    ref={listRef}
                    data={isWelcome ? [] : messages}
                    keyExtractor={(item) => item.id}
                    renderItem={renderItem}
                    contentContainerStyle={[styles.messages, isWelcome && styles.messagesWelcome]}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                    ListHeaderComponent={<View style={styles.listHeaderSpacer} />}
                    ListEmptyComponent={
                        isWelcome ? (
                            <View style={styles.welcome}>
                                <DisplayText style={styles.welcomeTitle}>What do you need?</DisplayText>
                                <Text style={[styles.welcomeBody, { color: vars.secondaryTextColor }]}>
                                    {messages[0].content}
                                </Text>
                                <View style={styles.suggestions}>
                                    {suggestions.map((suggestion) => (
                                        <Chip
                                            key={suggestion}
                                            label={suggestion}
                                            onPress={() => sendContent(suggestion)}
                                        />
                                    ))}
                                </View>
                            </View>
                        ) : undefined
                    }
                    ListFooterComponent={
                        <>
                            {sending && (
                                <View
                                    style={[styles.thinking, { backgroundColor: vars.surfaceColor }, vars.cardShadow]}
                                >
                                    <MascotArt mood="thinking" size={24} />
                                    <Text style={[styles.thinkingText, { color: vars.secondaryTextColor }]}>
                                        {downloadProgress === null
                                            ? (stage ?? "Thinking…")
                                            : `Downloading the offline model… ${downloadProgress}%`}
                                    </Text>
                                </View>
                            )}

                            <View style={styles.listFooterSpacer} />
                        </>
                    }
                />

                <View style={styles.composerOverlay}>
                    <LiquidGlassView style={styles.composer} isInteractive>
                        <TextInput
                            value={input}
                            onChangeText={setInput}
                            placeholder={`Ask about ${pageTitle.toLowerCase()}…`}
                            placeholderTextColor={vars.secondaryTextColor}
                            keyboardAppearance={appearance}
                            selectionColor={vars.accentColor}
                            style={[styles.input, { color: vars.textColor }]}
                            multiline
                            maxLength={1000}
                            editable={!sending}
                        />

                        <PressableScale
                            accessibilityRole="button"
                            accessibilityLabel="Send message"
                            onPress={send}
                            enabled={canSend}
                            style={[styles.send, { backgroundColor: vars.accentColor, opacity: canSend ? 1 : 0.35 }]}
                        >
                            {sending ? (
                                <ActivityIndicator size="small" color={vars.onAccentColor} />
                            ) : (
                                <ArrowUp size={20} color={vars.onAccentColor} strokeWidth={2.6} />
                            )}
                        </PressableScale>
                    </LiquidGlassView>
                </View>
            </KeyboardAvoidingView>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    // A plain cream header: the mascot, a rounded title and the provider line.
    header: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.m,
        paddingHorizontal: 20,
        paddingBottom: SPACING.m,
    },
    titleGroup: {
        flex: 1,
    },
    title: {
        fontFamily: DISPLAY_FONT,
        fontSize: 24,
        fontWeight: "800",
        letterSpacing: -0.4,
    },
    context: {
        fontSize: 13,
        fontWeight: "500",
        marginTop: 1,
    },
    keyboard: {
        flex: 1,
        zIndex: 1,
    },
    messages: {
        gap: 10,
        paddingHorizontal: 16,
    },
    messagesWelcome: {
        flexGrow: 1,
    },
    listHeaderSpacer: {
        height: SPACING.xs,
    },
    listFooterSpacer: {
        height: 96,
    },
    welcome: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: SPACING.l,
        paddingBottom: SPACING.xl,
    },
    welcomeTitle: {
        fontSize: 24,
        fontWeight: "800",
        letterSpacing: -0.4,
        textAlign: "center",
    },
    welcomeBody: {
        fontSize: 15,
        lineHeight: 21,
        textAlign: "center",
        marginTop: 6,
    },
    suggestions: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: SPACING.s,
        marginTop: SPACING.l,
    },
    message: {
        maxWidth: "85%",
        paddingHorizontal: 15,
        paddingVertical: 11,
        borderCurve: "continuous",
    },
    bubbleMine: {
        borderRadius: BUBBLE_RADIUS,
        borderBottomRightRadius: BUBBLE_TAIL_RADIUS,
    },
    bubbleTheirs: {
        borderRadius: BUBBLE_RADIUS,
        borderBottomLeftRadius: BUBBLE_TAIL_RADIUS,
    },
    messageWrap: {
        maxWidth: "85%",
    },
    messageMine: {
        alignSelf: "flex-end",
    },
    messageTheirs: {
        alignSelf: "flex-start",
    },
    resend: {
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "flex-end",
        gap: 5,
        marginTop: 6,
        minHeight: 30,
        paddingHorizontal: 12,
        borderRadius: BORDER_RADIUS_FULL,
    },
    resendText: {
        fontSize: 13,
        fontWeight: "600",
    },
    errorText: {
        fontSize: 13,
        lineHeight: 18,
        alignSelf: "flex-end",
        textAlign: "right",
        marginTop: 6,
    },
    messageText: {
        fontSize: 15,
        lineHeight: 21,
    },
    markdownList: {
        marginTop: 4,
        marginBottom: 4,
    },
    markdownListItem: {
        marginBottom: 4,
    },
    thinking: {
        alignSelf: "flex-start",
        alignItems: "center",
        borderRadius: BUBBLE_RADIUS,
        borderBottomLeftRadius: BUBBLE_TAIL_RADIUS,
        borderCurve: "continuous",
        paddingLeft: 10,
        paddingRight: 16,
        paddingVertical: 8,
        flexDirection: "row",
        gap: 8,
    },
    thinkingText: {
        fontSize: 14,
        fontWeight: "500",
    },
    composerOverlay: {
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 20,
        elevation: 20,
        paddingHorizontal: 16,
        paddingBottom: DOCK_BOTTOM,
    },
    // Solid floating surface (LiquidGlassView adds the float shadow); no
    // overflow clipping so the shadow survives.
    composer: {
        minHeight: COMPOSER_MIN_HEIGHT,
        maxHeight: 120,
        borderRadius: COMPOSER_MIN_HEIGHT / 2,
        borderCurve: "continuous",
        paddingLeft: BAR_PADDING_H,
        paddingRight: 8,
        paddingVertical: 6,
        flexDirection: "row",
        alignItems: "flex-end",
    },
    input: {
        flex: 1,
        minHeight: 40,
        maxHeight: 108,
        paddingVertical: 9,
        paddingHorizontal: 2,
        fontSize: BAR_FONT_SIZE,
        fontWeight: "400",
    },
    send: {
        width: COMPOSER_SEND_SIZE,
        height: COMPOSER_SEND_SIZE,
        borderRadius: COMPOSER_SEND_SIZE / 2,
        alignItems: "center",
        justifyContent: "center",
        marginLeft: 8,
        marginBottom: 2,
    },
})
