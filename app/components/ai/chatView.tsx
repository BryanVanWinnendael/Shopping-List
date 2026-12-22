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
import { ArrowUp, Check, ChevronDown, ChevronUp, CircleAlert, RotateCcw, SquarePen, Undo2 } from "lucide-react-native"
import LiquidGlassView from "@/components/native/liquidGlassView"
import { PressableScale } from "pressto"
import * as Haptics from "expo-haptics"
import Markdown from "react-native-markdown-display"
import Mascot, { MascotArt, MascotMood } from "@/components/mascot"
import { Chip, DisplayText } from "@/components/ui"
import useThemes from "@/hooks/themes/useThemes"
import { getActionContext, getAiContext, getPageTitle, isAdminPage, prepareAiContext } from "@/lib/ai/context"
import { getSuggestions } from "@/lib/ai/suggestions"
import { runAction, type ActionReceipt, type ChatCard } from "@/lib/ai/actions"
import ChatCards from "@/components/ai/recipeCards"
import { chat } from "@/lib/ai/chat"
import { getCapabilitiesReply, isCapabilitiesQuestion } from "@/lib/ai/capabilities"
import UsagePanel, { useUsageSummary } from "@/components/ai/usagePanel"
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

const RECIPE_DETAIL_REGEX = /^\/recipes\/[^/]+$/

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
    /** What the assistant actually changed, shown under its reply. */
    receipts?: UiReceipt[]
    /** Recipe cards and such, under the reply. */
    cards?: ChatCard[]
}

type UiReceipt = ActionReceipt & { state?: "undoing" | "undone" }

type UndoHandler = (messageId: string, index: number) => void

type CardActionHandler = (messageId: string, name: string, args: Record<string, unknown>) => Promise<boolean>

const friendlyError = (error: unknown) => {
    if (error instanceof CloudError) {
        const name = error.target.provider.name

        if (error.status === 401 || error.status === 403) {
            return `${name} rejected the API key. Check it in Settings.`
        }

        if (error.status === 402) {
            return `${name} is out of credit. Resend to try again later.`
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

const PROVIDER_LABELS: Record<AIProvider, string> = {
    cloud: "Cloud AI",
    "built-in": "Built-in AI",
    disabled: "AI",
}

const MessageBubble = memo(function MessageBubble({
    message,
    onResend,
    onUndo,
    onCardAction,
}: {
    message: Message
    onResend: (id: string, content: string) => void
    onUndo: UndoHandler
    onCardAction: CardActionHandler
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
        <View
            style={
                // Cards use the full width; plain messages stay bubble-sized.
                message.cards?.length
                    ? styles.messageWide
                    : [styles.messageWrap, mine ? styles.messageMine : styles.messageTheirs]
            }
        >
            {/* No text (the model couldn't write a reply after acting): the receipts say what happened. */}
            {!!message.content && (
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
            )}

            {!!message.cards?.length && (
                <ChatCards cards={message.cards} onAction={(name, args) => onCardAction(message.id, name, args)} />
            )}

            {!!message.receipts?.length && (
                <View style={styles.receipts}>
                    {message.receipts.map((receipt, index) => {
                        const undone = receipt.state === "undone"
                        const tone = undone ? vars.secondaryTextColor : receipt.ok ? vars.accentColor : vars.dangerColor
                        return (
                            <View
                                key={index}
                                style={[
                                    styles.receipt,
                                    {
                                        backgroundColor: undone
                                            ? vars.secondaryBackgroundColor
                                            : receipt.ok
                                              ? vars.accentSoftColor
                                              : vars.dangerSoftColor,
                                    },
                                ]}
                            >
                                {undone ? (
                                    <Undo2 size={13} color={tone} strokeWidth={2.4} />
                                ) : receipt.ok ? (
                                    <Check size={13} color={tone} strokeWidth={2.8} />
                                ) : (
                                    <CircleAlert size={13} color={tone} strokeWidth={2.4} />
                                )}
                                <Text
                                    style={[styles.receiptText, { color: tone }, undone && styles.receiptUndone]}
                                    numberOfLines={2}
                                >
                                    {receipt.text}
                                </Text>
                                {!!receipt.undo && !undone && (
                                    <PressableScale
                                        onPress={() => onUndo(message.id, index)}
                                        enabled={receipt.state !== "undoing"}
                                        accessibilityRole="button"
                                        accessibilityLabel={`Undo: ${receipt.text}`}
                                        hitSlop={8}
                                        style={[styles.undo, { backgroundColor: vars.surfaceColor }]}
                                    >
                                        {receipt.state === "undoing" ? (
                                            <ActivityIndicator size="small" color={tone} />
                                        ) : (
                                            <Text style={[styles.undoText, { color: tone }]}>Undo</Text>
                                        )}
                                    </PressableScale>
                                )}
                            </View>
                        )
                    })}
                </View>
            )}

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

    const pageTitle = useMemo(
        () => (RECIPE_DETAIL_REGEX.test(pathname) && recipeTitle ? recipeTitle : getPageTitle(pathname)),
        [pathname, recipeTitle]
    )
    const canSend = !!input.trim() && !sending

    // Short usage line in the header; tap it for the full overview.
    const usageSummary = useUsageSummary()
    const showsUsage = provider === "cloud"
    const [usageOpen, setUsageOpen] = useState(false)

    // Counter-based ids can't collide the way Date.now() can for two messages in the same millisecond.
    const createId = (prefix: string) => `${prefix}-${++idCounter.current}`

    // One conversation for the whole app: it stays when the user changes screen.
    useEffect(() => {
        void prepareAiContext()
    }, [])

    const newChat = useCallback(() => {
        if (sendingRef.current) return
        setMessages([])
        setInput("")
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
                    {
                        id: createId("assistant"),
                        role: "assistant",
                        content: getCapabilitiesReply(pageTitle, isAdminPage(pathname)),
                    },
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

            try {
                // Read the context when the user sends, so it has the latest app data.
                await prepareAiContext()

                const reply = await chat({
                    page: pageTitle,
                    pathname,
                    messages: history.map(({ role, content }) => ({ role, content })),
                    context: getAiContext(pathname),
                    actionContext: getActionContext(pathname),
                    provider,
                    onDownloadProgress: setDownloadProgress,
                    onStage: setStage,
                })

                setMessages((current) => [
                    ...current,
                    {
                        id: createId("assistant"),
                        role: "assistant",
                        // No text but cards or receipts: those are the answer, so no error and no empty bubble.
                        content:
                            reply.text ||
                            (reply.receipts.length || reply.cards.length ? "" : "I couldn't generate a response."),
                        receipts: reply.receipts,
                        cards: reply.cards,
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

    const setReceiptState = (messageId: string, index: number, state: UiReceipt["state"]) =>
        setMessages((current) =>
            current.map((message) =>
                message.id === messageId && message.receipts
                    ? {
                          ...message,
                          receipts: message.receipts.map((receipt, i) =>
                              i === index ? { ...receipt, state } : receipt
                          ),
                      }
                    : message
            )
        )

    // Card buttons (Add to list, Save, Open) run the same actions the assistant uses,
    // and their receipt (with Undo) joins the message they belong to.
    const pathnameRef = useRef(pathname)
    pathnameRef.current = pathname

    const runCardAction = useCallback<CardActionHandler>(async (messageId, name, args) => {
        const outcome = await runAction(name, args, getActionContext(pathnameRef.current))
        const receipt = outcome.receipt
        if (receipt) {
            setMessages((current) =>
                current.map((message) =>
                    message.id === messageId
                        ? { ...message, receipts: [...(message.receipts ?? []), receipt] }
                        : message
                )
            )
        }
        let failed = false
        try {
            failed = !!JSON.parse(outcome.content)?.error
        } catch {}
        return receipt ? receipt.ok : !failed
    }, [])

    const undo = useCallback<UndoHandler>(async (messageId, index) => {
        const receipt = messagesRef.current.find((message) => message.id === messageId)?.receipts?.[index]
        if (!receipt?.undo || receipt.state) return

        setReceiptState(messageId, index, "undoing")
        try {
            await receipt.undo()
            setReceiptState(messageId, index, "undone")
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
        } catch {
            setReceiptState(messageId, index, undefined)
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {})
        }
    }, [])

    // Nothing said yet: show the welcome state.
    const isWelcome = messages.length === 0 && !sending
    // Fresh per screen and whenever the welcome state shows again (e.g. after "new chat").
    const suggestions = useMemo(() => (isWelcome ? getSuggestions(pathname) : []), [pathname, isWelcome])
    const adminPage = isAdminPage(pathname)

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
        ({ item }: { item: Message }) => (
            <MessageBubble message={item} onResend={resend} onUndo={undo} onCardAction={runCardAction} />
        ),
        [resend, undo, runCardAction]
    )

    return (
        <View style={styles.container}>
            <View style={[styles.header, { backgroundColor: vars.backgroundColor }]}>
                <Mascot mood={mascotMood} size={56} ground={false} />

                <View style={styles.titleGroup}>
                    <Text accessibilityRole="header" style={[styles.title, { color: vars.textColor }]}>
                        Assistant
                    </Text>
                    {showsUsage ? (
                        <PressableScale
                            onPress={() => setUsageOpen((open) => !open)}
                            accessibilityRole="button"
                            accessibilityLabel={`AI usage${usageSummary ? `: ${usageSummary}` : ""}`}
                            accessibilityState={{ expanded: usageOpen }}
                            hitSlop={6}
                            style={styles.contextButton}
                        >
                            <Text style={[styles.context, { color: vars.secondaryTextColor }]} numberOfLines={1}>
                                {usageSummary || "AI usage"}
                            </Text>
                            {usageOpen ? (
                                <ChevronUp size={14} color={vars.secondaryTextColor} strokeWidth={2.4} />
                            ) : (
                                <ChevronDown size={14} color={vars.secondaryTextColor} strokeWidth={2.4} />
                            )}
                        </PressableScale>
                    ) : (
                        <Text style={[styles.context, { color: vars.secondaryTextColor }]} numberOfLines={1}>
                            {PROVIDER_LABELS[provider]}
                        </Text>
                    )}
                </View>

                {messages.length > 0 && (
                    <PressableScale
                        onPress={newChat}
                        enabled={!sending}
                        accessibilityRole="button"
                        accessibilityLabel="New chat"
                        hitSlop={8}
                        style={[styles.newChat, { backgroundColor: vars.accentSoftColor }]}
                    >
                        <SquarePen size={18} color={vars.accentColor} strokeWidth={2.2} />
                    </PressableScale>
                )}
            </View>

            {showsUsage && usageOpen && (
                <View style={[styles.usageCard, { backgroundColor: vars.surfaceColor }, vars.cardShadow]}>
                    <UsagePanel />
                </View>
            )}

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
                                    {adminPage
                                        ? "I can't change anything on admin pages, but you can still ask me questions."
                                        : `I work on every screen. You're on ${pageTitle} now.`}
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
                            placeholder="Ask anything…"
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
    messageWide: {
        alignSelf: "stretch",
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
    contextButton: {
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "flex-start",
        gap: 3,
        marginTop: 1,
    },
    usageCard: {
        marginHorizontal: 16,
        marginBottom: SPACING.m,
        padding: SPACING.l,
        borderRadius: 22,
        borderCurve: "continuous",
    },
    newChat: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: "center",
        justifyContent: "center",
    },
    receipts: {
        alignSelf: "flex-start",
        gap: 6,
        marginTop: 6,
    },
    receipt: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        minHeight: 28,
        paddingHorizontal: 10,
        borderRadius: BORDER_RADIUS_FULL,
    },
    receiptText: {
        flexShrink: 1,
        fontSize: 13,
        fontWeight: "600",
    },
    receiptUndone: {
        textDecorationLine: "line-through",
    },
    undo: {
        minWidth: 52,
        height: 24,
        marginLeft: 4,
        marginRight: -4,
        paddingHorizontal: 10,
        borderRadius: BORDER_RADIUS_FULL,
        alignItems: "center",
        justifyContent: "center",
    },
    undoText: {
        fontSize: 12,
        fontWeight: "700",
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
