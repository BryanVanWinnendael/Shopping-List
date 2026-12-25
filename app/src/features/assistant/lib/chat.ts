import { ChatOptions, ChatReply } from "@/features/assistant/types"
import { completeFallbackChat } from "@/features/assistant/lib/fallbackChat"

export async function chat(options: ChatOptions): Promise<ChatReply> {
    switch (options.provider) {
        case "built-in":
            return completeBuiltInChat(options)

        default:
            return completeFallbackChat(options)
    }
}

async function completeBuiltInChat(options: ChatOptions): Promise<ChatReply> {
    try {
        const { completeLocalChat } = await import("@/features/assistant/lib/localChat")

        return await completeLocalChat(options)
    } catch (error) {
        console.warn("Built-in AI failed, falling back to cloud AI:", error)

        return completeFallbackChat(options)
    }
}
