import { ErrorHandler, request } from "@/lib/http"
import { AssistantUsageResponse } from "@/types/generated/contracts/assistant"

export type ToolCall = {
    id: string
    type: "function"
    function: { name: string; arguments: string }
}

export type CloudMessage = {
    role: "system" | "user" | "assistant" | "tool"
    content: string
    tool_calls?: ToolCall[]
    tool_call_id?: string
}

type ChatRequest = { messages: CloudMessage[]; tools?: unknown[] }
type ChatAnswer = { content: string | null; tool_calls?: ToolCall[] | null }

// The server itself gives up a little earlier.
const TIMEOUT_MS = 60_000

/** The AI models, through the server: that has the keys, and picks a model that can answer. */
export const assistantClient = {
    chat: (body: ChatRequest, onError: ErrorHandler) =>
        request<ChatAnswer>({ url: "assistant/chat", method: "POST", body, timeout: TIMEOUT_MS }, onError),

    getUsage: (onError: ErrorHandler) => request<AssistantUsageResponse>({ url: "assistant/usage" }, onError),
}
