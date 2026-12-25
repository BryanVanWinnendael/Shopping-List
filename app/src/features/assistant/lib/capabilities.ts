const CAPABILITY_PATTERNS = [
    /^what can (you|u)( do)?[?.!]*$/,
    /^what do you do[?.!]*$/,
    /^how can you help( me)?[?.!]*$/,
    /^help( me)?[?.!]*$/,
    /^features[?.!]*$/,
    /^what'?s? (your )?(features|capabilities)[?.!]*$/,
    /^what are (your )?(features|capabilities)[?.!]*$/,
    /^capabilities[?.!]*$/,
    /^who are you[?.!]*$/,
    /^what are you[?.!]*$/,
]

export function isCapabilitiesQuestion(input: string) {
    const normalized = input.trim().toLowerCase()
    return CAPABILITY_PATTERNS.some((pattern) => pattern.test(normalized))
}

export function getCapabilitiesReply(pageTitle: string, adminPage = false) {
    if (adminPage) {
        return `This is an admin page, so I won't change anything here. You can still ask me questions, and on any other screen I can:

- **Manage your list**, weekly list and recipes
- **Find recipes** online and save them
- **Change the theme** or make a new one, accent color and text size`
    }

    return `Here's what I can do, from any screen:

- **Your list** — "add 5 apples", "I got the milk", "make it 6 apples", "clear the list"
- **Weekly list** — "add milk every week", "put my weekly items on the list"
- **Recipes** — "add the lasagna ingredients", "make it for 6", "what's missing for lasagna?", "favorite this"
- **New recipes** — "find a quick curry online", "save that recipe", "write me a pasta recipe and save it"
- **Your own recipes** — "add garlic to my pancakes", "rename it", "make it for 4 for good", "delete it"
- **Plans** — "plan 3 dinners for this week"
- **Products** — "find oat milk"
- **Themes** — "make a theme in the style of the sea", "create a random theme", "make it darker"
- **The app** — "dark mode", "make the accent purple", "bigger text", "open my weekly list"

Every change gets an **Undo** button. I can also see what's on ${pageTitle} right now.`
}
