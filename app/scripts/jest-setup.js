// What the app reads from `.env`, see src/lib/env.ts.
jest.mock("@/lib/env", () => ({
    env: { apiGateway: "https://test/api/", apiKey: "key", users: ["Anna", "Ben"], adminUsers: ["Anna"], firebase: {} },
}))

// The same one after jest.resetModules, like a phone that remembers.
jest.mock(
    "@react-native-async-storage/async-storage",
    () => (global.mockStorage ??= require("@react-native-async-storage/async-storage/jest/async-storage-mock"))
)
