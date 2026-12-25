// Finds the times in the steps of a recipe, in English and Dutch: "10 minutes", "10 à 15 min", "anderhalf uur", "1u30".

export type Duration = {
    /** Where it is in the text. */
    start: number
    end: number
    seconds: number
}

const HOUR = 3600
const MINUTE = 60

const WORDS: Record<string, number> = {
    ...{ one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 },
    ...{ twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, "forty-five": 45, sixty: 60 },
    ...{ één: 1, twee: 2, drie: 3, vier: 4, vijf: 5, zes: 6, zeven: 7, acht: 8, negen: 9, tien: 10 },
    ...{ twaalf: 12, vijftien: 15, twintig: 20, dertig: 30, veertig: 40, vijfenveertig: 45, zestig: 60 },
    ...{ a: 1, an: 1, een: 1, anderhalf: 1.5, half: 0.5, "½": 0.5, "¼": 0.25, "¾": 0.75, "1/2": 0.5, "1/4": 0.25 },
}

/** Whole expressions that aren't a number with a unit. */
const PHRASES: [RegExp, number][] = [
    [/three[- ]quarters of an hour|drie ?kwartier/y, 45 * MINUTE],
    [/(?:a )?quarter of an hour|(?:een )?kwartier(?:tje)?/y, 15 * MINUTE],
    [/(?:an? )?hour and a half/y, 1.5 * HOUR],
    [/(?:a )?half an hour|(?:a |een )?half[- ](?:hour|uur(?:tje)?)/y, 0.5 * HOUR],
]

const LETTER = "a-zà-ÿ"

// The longest words first: "forty-five" before "forty".
const WORD = Object.keys(WORDS)
    .sort((a, b) => b.length - a.length)
    .join("|")
const NUMBER = `\\d+(?:[.,]\\d+)? ?[½¼¾]|\\d+ 1/[24]|1/[24]|\\d+(?:[.,]\\d+)?|${WORD}`
const HOURS = "hours?|hrs?|uur(?:tje)?|uren|h|u"
const MINUTES = "minutes?|mins?|minuten|minuut(?:je)?|minuutjes"
const SECONDS = "seconds?|secs?|seconden?"

// The second number is for a range, such as "10 à 15 minutes".
const AMOUNT = new RegExp(
    `(${NUMBER})(?: ?(?:-|–|—|à|to|tot|or|of) ?(${NUMBER}))?[ -]?(${HOURS}|${MINUTES}|${SECONDS})(?![${LETTER}])`,
    "y"
)
/** The minutes in "1 hour and 20 minutes" and "1u30". */
const EXTRA_MINUTES = new RegExp(`,? ?(?:and |en )?(\\d+) ?(?:${MINUTES})(?![${LETTER}])|(\\d\\d)(?!\\d)`, "y")

const LETTER_OR_DIGIT = new RegExp(`[${LETTER}\\d.,/]`)

const SHORTEST = 5
const LONGEST = 24 * HOUR

function toNumber(text: string): number {
    if (text in WORDS) return WORDS[text]

    // "1½", "1 1/2"
    const mixed = text.match(/^([\d.,]+) ?([½¼¾]|1\/[24])$/)
    if (mixed) return toNumber(mixed[1]) + WORDS[mixed[2]]
    return Number(text.replace(",", "."))
}

const matchAt = (pattern: RegExp, text: string, index: number) => {
    pattern.lastIndex = index
    return pattern.exec(text)
}

function readAt(text: string, start: number): Duration | null {
    for (const [phrase, seconds] of PHRASES) {
        const match = matchAt(phrase, text, start)
        if (match) return { start, end: start + match[0].length, seconds }
    }

    const match = matchAt(AMOUNT, text, start)
    if (!match) return null

    const [whole, number, until, unit] = match
    // "2-4 minutes" is 3 minutes.
    const amount = until ? (toNumber(number) + toNumber(until)) / 2 : toNumber(number)
    const end = start + whole.length
    // "a second layer" is not a time.
    if (unit.startsWith("s")) return /^\d/.test(number) ? { start, end, seconds: Math.round(amount) } : null
    if (unit.startsWith("m")) return { start, end, seconds: Math.round(amount * MINUTE) }

    const extra = matchAt(EXTRA_MINUTES, text, end)
    // Two digits right behind it only belong to the short form, "1u30".
    if (!extra || (extra[2] && unit.length > 1)) return { start, end, seconds: Math.round(amount * HOUR) }

    const minutes = Number(extra[1] ?? extra[2])
    return {
        start,
        end: end + extra[0].length,
        // In "1 à 1u30" the minutes only belong to the second time.
        seconds: Math.round(amount * HOUR + (until ? minutes / 2 : minutes) * MINUTE),
    }
}

export function findDurations(step: string): Duration[] {
    // Not toLowerCase for every language: the text has to keep its length.
    const text = step.replace(/[A-ZÉ]/g, (letter) => letter.toLowerCase())
    const found: Duration[] = []

    for (let index = 0; index < text.length; index++) {
        // Only at the start of a word or number.
        if (index > 0 && LETTER_OR_DIGIT.test(text[index - 1])) continue

        const duration = readAt(text, index)
        if (!duration) continue
        if (duration.seconds >= SHORTEST && duration.seconds <= LONGEST) found.push(duration)
        index = duration.end - 1
    }
    return found
}

/** "10 min", "1 h 30 min", "4 min 30 sec" */
export function formatDuration(seconds: number) {
    const hours = Math.floor(seconds / HOUR)
    const minutes = Math.floor((seconds % HOUR) / MINUTE)
    const rest = seconds % MINUTE
    return [hours && `${hours} h`, minutes && `${minutes} min`, rest && `${rest} sec`].filter(Boolean).join(" ")
}

/** "9:05", "1:02:00" */
export function formatCountdown(seconds: number) {
    const hours = Math.floor(seconds / HOUR)
    const minutes = Math.floor((seconds % HOUR) / MINUTE)
    const twoDigits = (value: number) => String(value).padStart(2, "0")

    const rest = twoDigits(seconds % MINUTE)
    return hours ? `${hours}:${twoDigits(minutes)}:${rest}` : `${minutes}:${rest}`
}
