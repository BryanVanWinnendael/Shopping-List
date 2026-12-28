import { assistantClient, CloudMessage, ToolCall } from "@/features/assistant/api"
import {
    ACTION_NAMES,
    AI_TOOLS,
    actionLabel,
    runAction,
    type ActionReceipt,
    type ChatCard,
} from "@/features/assistant/actions"
import { createSystemPrompt } from "@/features/assistant/lib/prompt"
import { reloadAiUsage } from "@/features/assistant/lib/usage"
import { ChatOptions, ChatReply } from "@/features/assistant/types"
import { orThrow } from "@/lib/query"

const MAX_TOOL_ROUNDS = 4
// Older messages hardly matter, and every one of them counts for the limit per minute.
const MAX_HISTORY = 16

const TEXT_CALL_NAME = new RegExp(`"name"\\s*:\\s*"(${ACTION_NAMES.join("|")})"`)

// Some free models emit the call as raw text ({"name": ..., "arguments": {...}})
// instead of a formal tool call. Extract it by balancing braces from the name.
function extractTextCall(content: string): ToolCall | null {
    const nameMatch = content.match(TEXT_CALL_NAME)

    if (!nameMatch || nameMatch.index === undefined) return null

    const start = content.lastIndexOf("{", nameMatch.index)

    if (start === -1) return null

    let depth = 0

    for (let i = start; i < content.length; i++) {
        if (content[i] === "{") depth++
        if (content[i] === "}") depth--

        if (depth === 0) {
            try {
                const parsed = JSON.parse(content.slice(start, i + 1))

                if (parsed && ACTION_NAMES.includes(parsed.name)) {
                    return {
                        id: `textcall-${start}`,
                        type: "function" as const,
                        function: {
                            name: parsed.name as string,
                            arguments:
                                typeof parsed.arguments === "string"
                                    ? parsed.arguments
                                    : JSON.stringify(parsed.arguments ?? {}),
                        },
                    }
                }
            } catch {
                // Not valid JSON, treat the reply as plain text.
            }

            return null
        }
    }

    return null
}

// A request without tools must not have tool_calls or tool messages: providers reject those.
const stripToolHistory = (messages: CloudMessage[]): CloudMessage[] => {
    const clean: CloudMessage[] = []

    for (const message of messages) {
        if (message.role === "tool") continue

        if (message.role === "assistant" && message.tool_calls?.length) {
            const names = message.tool_calls.map((call) => call.function.name).join(", ")

            clean.push({
                role: "assistant",
                content: [message.content, `[tried to call: ${names}]`].filter(Boolean).join("\n"),
            })
            continue
        }

        clean.push(message)
    }

    return clean
}

/** One answer in progress. */
type Run = {
    /** The conversation so far, including the actions taken and their results. */
    messages: CloudMessage[]
    receipts: ActionReceipt[]
    cards: ChatCard[]
}

/**
 * Which cards to show. When something changed, the receipts tell the story
 * (a recipe looked up just to add its ingredients needs no card). A full
 * recipe beats a list of options; the same recipe shows once.
 */
function pickCards({ cards, receipts }: Run): ChatCard[] {
    if (receipts.some((receipt) => receipt.ok)) return []
    const seen = new Set<string>()
    const recipes = cards.filter((card) => {
        if (card.kind !== "recipe" || seen.has(card.recipe.title)) return false
        seen.add(card.recipe.title)
        return true
    })
    if (recipes.length) return recipes
    const lists = cards.filter((card) => card.kind === "recipes")
    return lists.length ? [lists[lists.length - 1]] : []
}

const reply = (text: string, run: Run): ChatReply => ({ text, receipts: run.receipts, cards: pickCards(run) })

const FINISH_INSTRUCTION = `You already took the actions above; their results are listed. Now tell the user what happened in one or two short, friendly sentences, in the same language as their last message. Mention anything that didn't work or that you need from them. Don't list everything again: the app shows the changes and any recipes as cards under your reply.`

/**
 * Writes the closing reply after actions ran, without tools, so nothing can
 * run twice. The action results go in as plain text, since providers reject
 * tool messages on a request without tools.
 */
async function closingReply({ messages }: Run, signal: AbortSignal) {
    const results = messages
        .filter((message) => message.role === "tool")
        .map((message) => message.content)
        .join("\n")

    // As a user turn: some models answer a trailing system message with nothing.
    const instruction = `(Note from the app, not from the user.) Action results:\n${results}\n\n${FINISH_INSTRUCTION}`
    const answer = await ask([...stripToolHistory(messages), { role: "user", content: instruction }], signal)
    return answer.content?.trim() ?? ""
}

const ask = (messages: CloudMessage[], signal: AbortSignal, tools?: typeof AI_TOOLS) =>
    orThrow(signal, (onError) => assistantClient.chat({ messages, tools }, onError))

/** Lets the model take actions and see their results, until it answers with text. */
async function converse(run: Run, { actionContext, onStage, signal }: ChatOptions) {
    // No tools at all on admin pages: the model can't even ask for an action.
    const tools = actionContext.adminPage ? undefined : AI_TOOLS

    for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
        onStage?.(round === 0 ? "Thinking…" : "Checking results…")

        const answer = await ask(run.messages, signal, tools)
        const text = answer.content?.trim() ?? ""
        const textCall = tools && extractTextCall(text)
        const calls = answer.tool_calls?.length ? answer.tool_calls : textCall ? [textCall] : []
        if (!calls.length) return text

        const labels = new Set(calls.map((call) => actionLabel(call.function.name)))
        onStage?.(`${[...labels].join(" + ")}…`)

        const messages: CloudMessage[] = [{ role: "assistant", content: text, tool_calls: calls }]
        for (const call of calls) {
            // Also in the middle of several actions.
            if (signal.aborted) return ""

            const { content, receipt, card } = await runAction(
                call.function.name,
                call.function.arguments,
                actionContext
            )
            if (receipt) run.receipts.push(receipt)
            if (card) run.cards.push(card)
            messages.push({ role: "tool", tool_call_id: call.id, content })
        }
        run.messages = [...run.messages, ...messages]
    }

    // Still calling actions after every round: stop and wrap up with what's done.
    return closingReply(run, signal)
}

export async function completeCloudChat(options: ChatOptions): Promise<ChatReply> {
    const { page, context, provider, actionContext, onStage, signal } = options
    const prompt = createSystemPrompt({ page, context, provider, adminPage: actionContext.adminPage })
    const run: Run = {
        messages: [{ role: "system", content: prompt }, ...options.messages.slice(-MAX_HISTORY)],
        receipts: [],
        cards: [],
    }

    try {
        return reply(await converse(run, options), run)
    } catch (error) {
        const acted = run.messages.some((message) => message.role === "tool")
        if (!acted) throw error
        if (signal.aborted) return reply("", run)

        // Something changed already, so never start over. Without a closing reply the receipts speak for themselves.
        onStage?.("Wrapping up…")
        return reply(await closingReply(run, signal).catch(() => ""), run)
    } finally {
        void reloadAiUsage()
    }
}
