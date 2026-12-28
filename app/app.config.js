const [latest] = require("./assets/updates.json")

export default {
    expo: {
        name: "Shopping List",
        slug: "shopping-list",
        scheme: "shopping-list-scheme",
        // The newest release notes decide it.
        version: latest.version,
        orientation: "portrait",
        icon: "./assets/icon.png",
        userInterfaceStyle: "automatic",
        newArchEnabled: true,

        splash: {
            image: "./assets/splash-icon.png",
            resizeMode: "contain",
            // Garden cream, so launch flows straight into the first screen.
            backgroundColor: "#FBF7F0",
        },

        ios: {
            supportsTablet: true,
            bundleIdentifier: "com.bryanvw.shoppinglist",
            appleTeamId: process.env.EXPO_APPLE_TEAM_ID,
            entitlements: {
                "aps-environment": "production",
            },
            infoPlist: {
                ITSAppUsesNonExemptEncryption: false,
                CFBundleDisplayName: "Shopping List",
                NSAlarmKitUsageDescription: "Cooking timers ring when they are done, also on silent.",
                NSSupportsLiveActivities: true,
                // Let animations run at 120fps on ProMotion iPhones instead of the 60fps cap.
                CADisableMinimumFrameDurationOnPhone: true,
            },
            googleServicesFile: process.env.GOOGLE_SERVICES_PLIST,
            config: {
                usesNonExemptEncryption: false,
            },
            // Only where Expo started counting, see autoIncrement in eas.json.
            buildNumber: "18",
        },

        android: {
            adaptiveIcon: {
                foregroundImage: "./assets/adaptive-icon.png",
                backgroundColor: "#FBF7F0",
            },
            edgeToEdgeEnabled: true,
            package: "com.bryanvw.shoppinglist",
            permissions: ["android.permission.RECORD_AUDIO"],
            googleServicesFile: process.env.GOOGLE_SERVICES_JSON,
        },

        web: {
            favicon: "./assets/icon.png",
            bundler: "metro",
        },

        experiments: {
            // Remembers what didn't change, so less has to render again.
            reactCompiler: true,
        },

        plugins: [
            "expo-router",
            "expo-image",
            "expo-status-bar",
            [
                "expo-image-picker",
                {
                    photosPermission: "The app accesses your photos.",
                },
            ],
            [
                "expo-document-picker",
                {
                    iCloudContainerEnvironment: "Production",
                },
            ],
            "@react-native-firebase/app",
            "./plugins/withFirebaseSceneFix",
            [
                "expo-build-properties",
                {
                    ios: {
                        useFrameworks: "static",
                        buildReactNativeFromSource: true,
                    },
                },
            ],
            [
                "expo-sensors",
                {
                    motionPermission: "Allow this app to detect when you shake your device to open the AI assistant.",
                },
            ],
            ["expo-ai-kit", { llm: true }],
            // Builds the targets folder: the countdown on the lock screen.
            "@bacons/apple-targets",
        ],

        extra: {
            router: {},
            eas: {
                projectId: "06fcfc72-3dba-4eaa-baed-ab078d5ddbd9",
            },
        },
    },
}
