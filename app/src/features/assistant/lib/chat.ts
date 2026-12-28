import { ChatOptions, ChatReply } from "@/features/assistant/types"
import { completeCloudChat } from "@/features/assistant/lib/cloudChat"

export async function chat(options: ChatOptions): Promise<ChatReply> {
    if (options.provider !== "built-in") return completeCloudChat(options)

    const { signal } = options
    try {
        const { completeLocalChat } = await import("@/features/assistant/lib/localChat")
        // The phone's own model can't be stopped, but nobody has to wait for it.
        const stopped = new Promise<never>((_resolve, reject) => {
            signal.addEventListener("abort", () => reject(new Error("Stopped")))
        })
        return await Promise.race([completeLocalChat(options), stopped])
    } catch (error) {
        if (signal.aborted) throw error

        console.warn("Built-in AI failed, falling back to cloud AI:", error)
        return completeCloudChat(options)
    }
}
