import { createSystemPrompt } from "@/features/assistant/lib/prompt"
import { getCloudChain, type CloudTarget } from "@/features/assistant/lib/cloudProviders"
import {
    ACTION_NAMES,
    AI_TOOLS,
    actionLabel,
    runAction,
    type ActionContext,
    type ActionReceipt,
    type ChatCard,
} from "@/features/assistant/actions"
import { recordAiFailure, recordAiSuccess } from "@/features/assistant/lib/usage"
import { ChatOptions, ChatReply } from "@/features/assistant/types"

type ChatMessage = {
    role: "system" | "user" | "assistant" | "tool"
    content: string
    tool_calls?: {
        id: string
        type: "function"
        function: { name: string; arguments: string }
    }[]
    tool_call_id?: string
}

const MAX_TOOL_ROUNDS = 4
const MAX_TOKENS = 1200

class CloudError extends Error {
    status: number
    target: CloudTarget

    constructor(status: number, target: CloudTarget, message: string) {
        super(message)
        this.name = "CloudError"
        this.status = status
        this.target = target
    }
}

export { CloudError }

/**
 * Provider hiccups are expected (free tiers hit limits all the time) and the
 * next provider takes over, so they're logged quietly: console.warn/error
 * would pop up as a LogBox banner in dev builds. Only a failure of the last
 * provider reaches the user, as the chat's error message.
 */
const quiet = (...args: unknown[]) => {
    if (__DEV__) console.log("[ai]", ...args)
}

async function requestCloud(target: CloudTarget, messages: ChatMessage[], withTools: boolean) {
    const response = await fetch(`${target.provider.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${target.apiKey}`,
            ...target.provider.extraHeaders,
        },
        body: JSON.stringify({
            model: target.model,
            messages,
            temperature: 0.3,
            max_completion_tokens: MAX_TOKENS,
            ...(withTools ? { tools: AI_TOOLS, tool_choice: "auto" } : {}),
        }),
    })

    if (!response.ok) {
        const errorText = await response.text()
        recordAiFailure(target, response.status, response.headers)

        quiet(`${target.provider.name} request failed (${target.model}, ${response.status})`, errorText)

        throw new CloudError(
            response.status,
            target,
            `${target.provider.name} request failed (${response.status}): ${errorText}`
        )
    }

    const data = await response.json()

    // Meter every call: tokens on this phone, and the provider's own limits from its headers.
    recordAiSuccess(target, response.headers)

    return data
}

const extractContent = (data: any) => data?.choices?.[0]?.message?.content?.trim()
const extractToolCalls = (data: any) => data?.choices?.[0]?.message?.tool_calls ?? []

const TEXT_CALL_NAME = new RegExp(`"name"\\s*:\\s*"(${ACTION_NAMES.join("|")})"`)

// Some free models emit the call as raw text ({"name": ..., "arguments": {...}})
// instead of a formal tool call. Extract it by balancing braces from the name.
function extractTextCall(content: string | undefined | null) {
    if (!content) return null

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

// A retry without tools must not resend tool_calls or tool messages:
// providers reject tool history when no tools are defined on the request.
const stripToolHistory = (messages: ChatMessage[]): ChatMessage[] => {
    const clean: ChatMessage[] = []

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

/** One answer in progress, shared across providers so actions never run twice. */
type Run = {
    /** The conversation so far, including the actions taken and their results. */
    messages: ChatMessage[]
    receipts: ActionReceipt[]
    cards: ChatCard[]
    /** True once any action ran: from then on only a closing reply is needed. */
    acted: boolean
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
async function finishWithoutTools(target: CloudTarget, run: Run): Promise<string> {
    const results = run.messages
        .filter((message) => message.role === "tool")
        .map((message) => message.content)
        .join("\n")

    const data = await requestCloud(
        target,
        [
            ...stripToolHistory(run.messages),
            // As a user turn: some models answer a trailing system message with nothing.
            {
                role: "user",
                content: `(Note from the app, not from the user.) Action results:\n${results}\n\n${FINISH_INSTRUCTION}`,
            },
        ],
        false
    )
    const content = extractContent(data)
    if (!content) throw new Error(`${target.provider.name} returned an empty closing reply`)
    return content
}

async function completeWithTarget(
    target: CloudTarget,
    run: Run,
    actionContext: ActionContext,
    onStage?: (stage: string | null) => void
): Promise<string> {
    // No tools at all on admin pages: the model can't even ask for an action.
    let withTools = !actionContext.adminPage
    let current: ChatMessage[] = [...run.messages]

    for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
        let data: any

        onStage?.(round === 0 ? "Thinking…" : "Checking results…")

        try {
            data = await requestCloud(target, current, withTools)
        } catch (error) {
            // Some free endpoints reject function calling outright.
            // Retry once as a plain chat so the user still gets an answer.
            if (withTools && error instanceof CloudError && error.status === 400) {
                // After actions ran, a plain retry would lose their results: write the closing reply instead.
                if (run.acted) return finishWithoutTools(target, run)
                quiet(`${target.provider.name} (${target.model}) rejected tools, retrying without them.`)
                withTools = false
                current = stripToolHistory(current)
                data = await requestCloud(target, current, false)
            } else {
                throw error
            }
        }

        const toolCalls = withTools ? extractToolCalls(data) : []
        const textCall = withTools && !toolCalls.length ? extractTextCall(extractContent(data)) : null
        const calls = textCall ? [textCall] : toolCalls

        if (!calls.length) {
            const content = extractContent(data)

            if (content) {
                return content
            }

            // Reasoning models sometimes answer an action result with nothing at all.
            if (run.acted) return finishWithoutTools(target, run)

            quiet(`${target.provider.name} (${target.model}) returned an empty response.`, data)
            throw new Error(`${target.provider.name} returned an empty response`)
        }

        current = [
            ...current,
            {
                role: "assistant",
                content: extractContent(data) ?? "",
                tool_calls: calls,
            },
        ]

        const labels = [
            ...new Set(calls.map((call: { function: { name: string } }) => actionLabel(call.function.name))),
        ]
        onStage?.(`${labels.join(" + ")}…`)

        for (const call of calls) {
            const outcome = await runAction(call.function.name, call.function.arguments, actionContext)

            if (outcome.receipt) run.receipts.push(outcome.receipt)
            if (outcome.card) run.cards.push(outcome.card)
            current.push({
                role: "tool",
                tool_call_id: call.id,
                content: outcome.content,
            })
        }

        run.messages = current
        run.acted = true
    }

    // Still calling actions after every round: stop and wrap up with what's done.
    return finishWithoutTools(target, run)
}

export async function completeFallbackChat({
    page,
    messages,
    context,
    actionContext,
    provider,
    onStage,
}: ChatOptions): Promise<ChatReply> {
    const systemMessage: ChatMessage = {
        role: "system",
        content: createSystemPrompt({ page, context, provider, adminPage: actionContext.adminPage }),
    }

    const requestMessages: ChatMessage[] = [systemMessage, ...messages.map(({ role, content }) => ({ role, content }))]

    const chain = getCloudChain()

    if (chain.length === 0) {
        throw new Error("No cloud AI provider is configured")
    }

    // Walk the chain, falling through when a provider is out of quota or
    // returns nothing usable. The first good answer wins.
    let lastError: unknown = null
    const run: Run = { messages: requestMessages, receipts: [], cards: [], acted: false }

    for (const [index, target] of chain.entries()) {
        try {
            return reply(await completeWithTarget(target, run, actionContext, onStage), run)
        } catch (error) {
            lastError = error

            // Actions already ran: never redo them. Let the other providers only
            // write the closing reply; if none can, the receipts speak for themselves.
            if (run.acted) {
                onStage?.("Wrapping up…")
                for (const next of chain.slice(index + 1)) {
                    try {
                        return reply(await finishWithoutTools(next, run), run)
                    } catch (finishError) {
                        quiet(`${next.provider.name} (${next.model}) couldn't write the closing reply.`, finishError)
                    }
                }
                return reply("", run)
            }

            // Nothing ran yet, so any failure (quota, overload, a retired model,
            // the network) is safe to retry on the next provider. The last error
            // is reported when they all fail.
            quiet(`${target.provider.name} (${target.model}) failed, trying the next provider.`, error)
        }
    }

    throw lastError instanceof Error ? lastError : new Error("All cloud AI providers are unavailable")
}
