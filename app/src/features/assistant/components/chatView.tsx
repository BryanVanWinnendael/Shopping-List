import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { FlatList, StyleSheet, Text, View } from "react-native"
import Composer from "@/components/inputs/composer"
import MiniMascot from "@/components/miniMascot"
import { Chip, DisplayText } from "@/components/ui"
import KeyboardPadding from "@/components/keyboardPadding"
import useThemes from "@/theme/useThemes"
import { isAdminPage } from "@/features/assistant/lib/context"
import { getSuggestions } from "@/features/assistant/lib/suggestions"
import { Message, useChat } from "@/features/assistant/useChat"
import { SPACING } from "@/theme/tokens"
import { AIProvider } from "@/features/assistant/types"
import MessageBubble, { BUBBLE_RADIUS, BUBBLE_TAIL_RADIUS } from "@/features/assistant/components/messageBubble"
import ChatHeader from "@/features/assistant/components/chatHeader"

// How long the header mascot looks sad after a message fails.
const SAD_DURATION = 2500

type Props = {
    pathname: string
    provider: AIProvider
}

export default function ChatView({ pathname, provider }: Props) {
    const { vars } = useThemes()
    const { messages, sending, status, pageTitle, newChat, send, stop, resend, undo, runCardAction } = useChat(
        pathname,
        provider
    )

    const [input, setInput] = useState("")
    const listRef = useRef<FlatList<Message>>(null)

    const sendText = (text: string) => {
        if (!text || sending) return
        setInput("")
        void send(text)
    }

    // Scroll to the newest message, and to the thinking indicator when it appears.
    useEffect(() => {
        if (!messages.length) return

        requestAnimationFrame(() => {
            listRef.current?.scrollToEnd({ animated: true })
        })
    }, [messages.length, sending])

    // Nothing said yet: show the welcome state.
    const isWelcome = messages.length === 0 && !sending
    // Fresh per screen and whenever the welcome state shows again (e.g. after "new chat").
    const suggestions = useMemo(() => (isWelcome ? getSuggestions(pathname) : []), [pathname, isWelcome])
    const adminPage = isAdminPage(pathname)

    // The mascot looks sad for a moment when a message fails.
    const last = messages.at(-1)
    const failedId = last?.failed ? last.id : null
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

    const startOver = () => {
        newChat()
        setInput("")
    }

    const renderItem = useCallback(
        ({ item }: { item: Message }) => (
            <MessageBubble message={item} onResend={resend} onUndo={undo} onCardAction={runCardAction} />
        ),
        [resend, undo, runCardAction]
    )

    return (
        <View style={styles.container}>
            <ChatHeader
                mood={sending ? "thinking" : sad ? "sad" : isWelcome ? "wave" : "calm"}
                provider={provider}
                newChat={messages.length > 0 ? startOver : undefined}
                disabled={sending}
            />

            <KeyboardPadding style={styles.keyboard}>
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
                                            onPress={() => sendText(suggestion)}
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
                                    <MiniMascot mood="thinking" size={24} />
                                    <Text style={[styles.thinkingText, { color: vars.secondaryTextColor }]}>
                                        {status}
                                    </Text>
                                </View>
                            )}

                            <View style={styles.listFooterSpacer} />
                        </>
                    }
                />

                <View style={styles.composerOverlay}>
                    <Composer
                        value={input}
                        onChangeText={setInput}
                        placeholder="Ask anything…"
                        multiline
                        maxLength={1000}
                        editable={!sending}
                        onSend={() => sendText(input.trim())}
                        sendLabel="Send message"
                        canSend={!!input.trim() && !sending}
                        loading={sending}
                        onStop={stop}
                    />
                </View>
            </KeyboardPadding>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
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
    },
})
