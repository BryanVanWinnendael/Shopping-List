import type { ActionContext, ActionReceipt } from "@/lib/ai/actions/types"

export type ChatMessage = {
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
}

export type ChatReply = {
    text: string
    /** What actually changed, one line per action that changed data. */
    receipts: ActionReceipt[]
}

export type AIProvider = "cloud" | "built-in" | "disabled"
