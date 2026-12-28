import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import * as Haptics from "expo-haptics"
import { useGlobalSearchParams } from "expo-router"
import { runAction, type ActionReceipt, type ChatCard } from "@/features/assistant/actions"
import { getCapabilitiesReply, isCapabilitiesQuestion } from "@/features/assistant/lib/capabilities"
import { chat } from "@/features/assistant/lib/chat"
import {
    getActionContext,
    getAiContext,
    getPageTitle,
    isAdminPage,
    prepareAiContext,
} from "@/features/assistant/lib/context"
import { AIProvider } from "@/features/assistant/types"
import { explainError } from "@/lib/errors"
import { RequestError } from "@/lib/query"

const RECIPE_DETAIL_REGEX = /^\/recipes\/[^/]+$/

export type Message = {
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

export type UndoHandler = (messageId: string, index: number) => void

export type CardActionHandler = (messageId: string, name: string, args: Record<string, unknown>) => Promise<boolean>

const friendlyError = (error: unknown) => {
    const code = error instanceof RequestError ? error.code : "internal"
    if (code === "rate_limited") return "The AI is at its limit. Wait a moment and resend."
    if (code === "unavailable") return "No AI can answer right now. Resend to try again."
    if (code === "not_found") return "The server doesn't have the assistant yet."
    return `${explainError(code)} Resend to try again.`
}

/** The conversation with the assistant. There is one for the whole app: it stays when the user changes screen. */
export function useChat(pathname: string, provider: AIProvider) {
    const { title } = useGlobalSearchParams<{ title?: string }>()
    const recipeTitle = Array.isArray(title) ? title[0] : title

    const [messages, setMessages] = useState<Message[]>([])
    const [sending, setSending] = useState(false)
    const [downloadProgress, setDownloadProgress] = useState<number | null>(null)
    const [stage, setStage] = useState<string | null>(null)

    const idCounter = useRef(0)
    const messagesRef = useRef<Message[]>([])
    const sendingRef = useRef(false)
    const stopRef = useRef<AbortController | null>(null)

    messagesRef.current = messages
    sendingRef.current = sending

    const pageTitle = useMemo(
        () => (RECIPE_DETAIL_REGEX.test(pathname) && recipeTitle ? recipeTitle : getPageTitle(pathname)),
        [pathname, recipeTitle]
    )

    // Counter-based ids can't collide the way Date.now() can for two messages in the same millisecond.
    const createId = (prefix: string) => `${prefix}-${++idCounter.current}`

    useEffect(() => {
        void prepareAiContext()
    }, [])

    const newChat = useCallback(() => {
        if (!sendingRef.current) setMessages([])
    }, [])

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

            const { signal } = (stopRef.current = new AbortController())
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
                    signal,
                })

                setMessages((current) => [
                    ...current,
                    {
                        id: createId("assistant"),
                        role: "assistant",
                        // No text but cards or receipts: those are the answer, so no error and no empty bubble.
                        content:
                            reply.text ||
                            (reply.receipts.length || reply.cards.length
                                ? ""
                                : signal.aborted
                                  ? "Stopped."
                                  : "I couldn't generate a response."),
                        receipts: reply.receipts,
                        cards: reply.cards,
                    },
                ])
            } catch (error) {
                // Quiet: the message shows it, and the models being at their limit is nothing special.
                if (__DEV__) console.log("AI chat failed:", error)
                const reason = signal.aborted ? "Stopped. Resend to try again." : friendlyError(error)

                setMessages((current) =>
                    current.map((message) =>
                        message.id === messageId ? { ...message, failed: true, error: reason } : message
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

    const stop = useCallback(() => stopRef.current?.abort(), [])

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

    /** What the assistant is doing, while it works on an answer. */
    const status = !sending
        ? null
        : downloadProgress === null
          ? (stage ?? "Thinking…")
          : `Downloading the offline model… ${downloadProgress}%`

    return { messages, sending, status, pageTitle, newChat, send: sendContent, stop, resend, undo, runCardAction }
}
