import { memo, useMemo } from "react"
import { ActivityIndicator, StyleSheet, Text, View } from "react-native"
import { Check, CircleAlert, RotateCcw, Undo2 } from "lucide-react-native"
import { PressableScale } from "pressto"
import Markdown from "react-native-markdown-display"
import useThemes from "@/theme/useThemes"
import ChatCards from "@/features/assistant/components/chatCards"
import { Message, UndoHandler, CardActionHandler } from "@/features/assistant/useChat"
import { BORDER_RADIUS_FULL, BORDER_RADIUS_S } from "@/theme/tokens"

// Bubble corners: soft everywhere except the small "tail" corner nearest the speaker.
export const BUBBLE_RADIUS = 22

export const BUBBLE_TAIL_RADIUS = 8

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

export default MessageBubble

const styles = StyleSheet.create({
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
})
