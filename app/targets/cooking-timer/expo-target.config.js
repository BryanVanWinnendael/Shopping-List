/** The countdown of a cooking timer on the lock screen and in the Dynamic Island. */
/** @type {import('@bacons/apple-targets/app.plugin').Config} */
module.exports = {
    type: "widget",
    name: "CookingTimer",
    displayName: "Shopping List",
    bundleIdentifier: ".cookingtimer",
    // AlarmKit starts here. Older iPhones ignore it, the app itself still runs on them.
    deploymentTarget: "26.0",
    frameworks: ["SwiftUI", "WidgetKit", "ActivityKit", "AlarmKit"],
}
