import { generateText, type LLMMessage } from "expo-ai-kit"
import { ChatOptions, ChatReply } from "@/types/ai"
import { createSystemPrompt } from "@/lib/ai/prompt"

/** On-device model: answers questions, but has no actions. */
export async function completeLocalChat({
    page,
    messages,
    context,
    provider,
    actionContext,
}: ChatOptions): Promise<ChatReply> {
    const llmMessages: LLMMessage[] = [
        {
            role: "system",
            content: createSystemPrompt({ page, context, provider, adminPage: actionContext.adminPage }),
        },
        ...messages.map((message): LLMMessage => ({ role: message.role, content: message.content })),
    ]

    const result = await generateText(llmMessages)

    return { text: result.text.trim(), receipts: [], cards: [] }
}
