const globals = require("globals")
const expo = require("eslint-config-expo/flat")

module.exports = [
    ...expo,
    { ignores: ["src/types/generated/**", "ios/**", "android/**", ".expo/**"] },
    {
        rules: {
            // Quotes and apostrophes in a text are fine in React Native.
            "react/no-unescaped-entities": "off",
            // These two don't know that gestures and animations run outside of rendering. The React Compiler leaves
            // such components alone by itself.
            "react-hooks/refs": "off",
            "react-hooks/set-state-in-effect": "off",
            // They can't read the types of expo-notifications and expo-router, and TypeScript checks the same.
            "import/namespace": "off",
            "import/no-named-as-default": "off",
        },
    },
    {
        files: ["**/*.test.*", "scripts/jest-setup.js"],
        languageOptions: { globals: globals.jest },
        rules: { "@typescript-eslint/no-require-imports": "off" },
    },
]
