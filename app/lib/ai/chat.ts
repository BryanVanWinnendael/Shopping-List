import { ChatOptions, ChatReply } from "@/types/ai"
import { completeFallbackChat } from "./fallbackChat"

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
        const { completeLocalChat } = await import("./localChat")

        return await completeLocalChat(options)
    } catch (error) {
        console.warn("Built-in AI failed, falling back to cloud AI:", error)

        return completeFallbackChat(options)
    }
}
