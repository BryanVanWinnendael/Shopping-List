const { readFileSync } = require("fs")
const [latest] = require("./assets/updates.json")

/** Of this app on expo.dev. */
const PROJECT_ID = "06fcfc72-3dba-4eaa-baed-ab078d5ddbd9"

/** What the app itself needs, see src/lib/env.ts. */
function readEnv() {
    const { API_GATEWAY, API_KEY, USERS = "[]", ADMIN_USERS = "[]", EAS_BUILD, NEEDS_SETTINGS } = process.env
    const firebase = readFirebase()

    // Better no build than one that can't reach anything.
    if ((EAS_BUILD || NEEDS_SETTINGS) && !(API_GATEWAY && API_KEY && firebase.databaseURL)) {
        throw new Error("API_GATEWAY, API_KEY or GOOGLE_SERVICES_PLIST is missing in the environment variables")
    }
    return {
        apiGateway: API_GATEWAY,
        apiKey: API_KEY,
        users: JSON.parse(USERS),
        adminUsers: JSON.parse(ADMIN_USERS),
        firebase,
    }
}

/** Builds use the real database, from the file that Firebase gives. Development has its own in `.env`. */
function readFirebase() {
    const { env } = process
    if (!env.GOOGLE_SERVICES_PLIST) {
        return {
            apiKey: env.API_KEY_DEV,
            authDomain: env.AUTH_DOMAIN_DEV,
            projectId: env.PROJECT_ID_DEV,
            storageBucket: env.STORAGE_BUCKET_DEV,
            messagingSenderId: env.MESSAGING_SENDER_ID_DEV,
            appId: env.APP_ID_DEV,
            databaseURL: env.DATABASE_URL_DEV,
        }
    }

    const plist = readFileSync(env.GOOGLE_SERVICES_PLIST, "utf8")
    const read = (key) => plist.match(new RegExp(`<key>${key}</key>\\s*<string>(.*?)</string>`))?.[1]
    return {
        apiKey: read("API_KEY"),
        projectId: read("PROJECT_ID"),
        storageBucket: read("STORAGE_BUCKET"),
        messagingSenderId: read("GCM_SENDER_ID"),
        appId: read("GOOGLE_APP_ID"),
        databaseURL: read("DATABASE_URL"),
    }
}

export default {
    expo: {
        name: "Shopping List",
        slug: "shopping-list",
        scheme: "shopping-list-scheme",
        // The newest release notes decide it.
        version: latest.version,
        // Fixes without a new build, see .github/workflows/update-app.yml. They only go to the same version of the app.
        updates: { url: `https://u.expo.dev/${PROJECT_ID}` },
        runtimeVersion: { policy: "appVersion" },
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
                "expo-sensors",
                {
                    motionPermission: "Allow this app to detect when you shake your device to open the AI assistant.",
                },
            ],
            // Builds the targets folder: the countdown on the lock screen.
            "@bacons/apple-targets",
        ],

        extra: {
            ...readEnv(),
            router: {},
            eas: {
                projectId: PROJECT_ID,
            },
        },
    },
}
