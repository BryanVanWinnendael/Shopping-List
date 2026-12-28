const { readFileSync } = require("fs")

const PACKAGE = "lucide-react-native"

/** The file of each icon. An icon can have several names. */
function readIcons() {
    const index = readFileSync(require.resolve(`${PACKAGE}/dist/esm/${PACKAGE}.js`), "utf8")
    const files = new Map()
    for (const [, names, file] of index.matchAll(/^export \{(.+)\} from '\.\/(icons\/.+)';$/gm)) {
        for (const [, name] of names.matchAll(/default as (\w+)/g)) files.set(name, `${PACKAGE}/dist/esm/${file}`)
    }
    return files
}

/**
 * Babel plugin that imports each icon from its own file. Otherwise all 1,600 of them end up in the app, for the few
 * that it uses.
 */
module.exports = function ({ types: t }) {
    const icons = readIcons()

    return {
        name: "lucide-icons",
        visitor: {
            ImportDeclaration(path) {
                const { source, specifiers, importKind } = path.node
                if (source.value !== PACKAGE || importKind === "type") return

                path.replaceWithMultiple(
                    specifiers
                        // Types are gone after compiling.
                        .filter(({ imported, importKind }) => importKind !== "type" && icons.has(imported?.name))
                        .map(({ imported, local }) =>
                            t.importDeclaration(
                                [t.importDefaultSpecifier(local)],
                                t.stringLiteral(icons.get(imported.name))
                            )
                        )
                )
            },
        },
    }
}
