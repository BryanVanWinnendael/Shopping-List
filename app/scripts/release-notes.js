// Prints the release notes of a version as Markdown, for the release on GitHub.
// Stops when the version isn't the newest one in assets/updates.json, because the app would show another version then.
//
// node scripts/release-notes.js 3.1.0

const [latest] = require("../assets/updates.json")

const SECTIONS = { new: "New", improved: "Improved", removed: "Removed" }

const version = process.argv[2]

if (latest.version !== version) {
    console.error(
        `::error::The newest release notes are for ${latest.version}, not ${version}. Add the notes of ${version} to app/assets/updates.json first.`
    )
    process.exit(1)
}

const toLine = ({ title, text }) => (title ? `- **${title}**: ${text}` : `- ${text}`)

const sections = Object.entries(SECTIONS).flatMap(([type, name]) => {
    const notes = latest.notes.filter((note) => note.type === type)
    return notes.length ? [`### ${name}`, notes.map(toLine).join("\n")] : []
})

console.log([`## ${latest.headline}`, ...sections].join("\n\n"))
