const { transformSync } = require("@babel/core")

const compile = (code) => transformSync(code, { plugins: [require.resolve("./babel-lucide")], configFile: false }).code

it("imports an icon from its own file", () => {
    expect(compile('import { X, CircleAlert as Alert } from "lucide-react-native"')).toBe(
        'import X from "lucide-react-native/dist/esm/icons/x.js";\n' +
            'import Alert from "lucide-react-native/dist/esm/icons/circle-alert.js";'
    )
})

it("leaves other imports alone", () => {
    expect(compile('import { X } from "other";')).toBe('import { X } from "other";')
})
