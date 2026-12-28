import type { ActionContext, ActionReceipt, ChatCard } from "@/features/assistant/actions/types"

type ChatMessage = {
    role: "user" | "assistant"
    content: string
}

export type ChatContext = {
    type: string
    [key: string]: unknown
}

export type ChatOptions = {
    page: string
    pathname: string
    messages: ChatMessage[]
    context: ChatContext
    /** What actions can reach when they run (e.g. the open recipe). */
    actionContext: ActionContext
    provider: AIProvider
    onDownloadProgress?: (progress: number) => void
    onStage?: (stage: string | null) => void
    /** For when the user stops the answer. */
    signal: AbortSignal
}

export type ChatReply = {
    text: string
    /** What actually changed, one line per action that changed data. */
    receipts: ActionReceipt[]
    /** Rich content to show under the reply, e.g. recipe cards. */
    cards: ChatCard[]
}

export type AIProvider = "cloud" | "built-in" | "disabled"
