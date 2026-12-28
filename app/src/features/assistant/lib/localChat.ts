import { requireOptionalNativeModule } from "expo"
import { ChatOptions, ChatReply } from "@/features/assistant/types"
import { createSystemPrompt } from "@/features/assistant/lib/prompt"

type OnDeviceAI = {
    isAvailable: () => boolean
    generate: (instructions: string, prompt: string) => Promise<string>
}

/** From modules/on-device-ai. Expo Go doesn't have it. */
const onDeviceAI = requireOptionalNativeModule<OnDeviceAI>("OnDeviceAI")

export const supportsOnDeviceAI = () => onDeviceAI?.isAvailable() ?? false

/** The model is small, and so is what it can read at once. */
const MAX_HISTORY = 6

/** On-device model: answers questions, but has no actions. */
export async function completeLocalChat(options: ChatOptions): Promise<ChatReply> {
    if (!onDeviceAI) throw new Error("This app has no on-device AI")

    const { page, messages, context, provider, actionContext } = options
    const instructions = createSystemPrompt({ page, context, provider, adminPage: actionContext.adminPage })
    const conversation = messages.slice(-MAX_HISTORY).map(({ role, content }) => `${role.toUpperCase()}: ${content}`)

    const text = await onDeviceAI.generate(instructions, [...conversation, "ASSISTANT:"].join("\n"))
    return { text: text.trim(), receipts: [], cards: [] }
}
