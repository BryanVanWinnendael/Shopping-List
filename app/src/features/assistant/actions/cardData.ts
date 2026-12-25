import { ChatCard } from "@/features/assistant/actions/types"

/**
 * Card data rides along on the result under a symbol key: JSON.stringify
 * skips it, so image urls and such never cost the model any tokens.
 */
export const CARD = Symbol("card")

type WithCard = { [CARD]?: ChatCard }

export const cardOf = (result: unknown) => (result as WithCard | null)?.[CARD] ?? null
