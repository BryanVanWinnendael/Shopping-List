export const delay = (ms: number) => new Promise((res) => setTimeout(res, ms))

/** "1 person", "2 persons". */
export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`
