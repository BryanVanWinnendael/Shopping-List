# Shopping List - App

## Requirements

### Apple

Generate a p8 file and place this in the root.
https://developer.apple.com/help/account/keys/create-a-private-key/

#### .env

```
EXPO_ASC_KEY_ID=***
EXPO_ASC_ISSUER_ID=***
EXPO_APPLE_TEAM_ID=***
EXPO_APPLE_TEAM_TYPE=***
EXPO_APPLE_ID=***
```

EXPO_ASC_KEY_ID:
App Store Connect → Users and Access → Integrations -> +Active -> Create -> Key ID

EXPO_ASC_ISSUER_ID:
App Store Connect → Users and Access -> Integrations -> Issuer ID

EXPO_APPLE_TEAM_ID:
https://developer.apple.com/account#MembershipDetailsCard

EXPO_APPLE_TEAM_TYPE:
Usually COMPANY or INDIVIDUAL

EXPO_APPLE_ID:
Your Apple developer email

### Firebase

Generate the google-services.json and GoogleService-Info.plist files for your project. Place these in the root and
upload these to expo.dev Environment variables as GOOGLE_SERVICES_PLIST and GOOGLE_SERVICES_JSON.

Enable Realtime Database and Authentication in the Project Overview. For Authentication you will only need to enable
Authentication sign-in method.

#### .env

Firebase Console → Project Settings → General → Your Apps and copy values for:

```
API_KEY_DEV=***
AUTH_DOMAIN_DEV=***
PROJECT_ID_DEV=***
STORAGE_BUCKET_DEV=***
MESSAGING_SENDER_ID_DEV=***
APP_ID_DEV=***
DATABASE_URL_DEV=***
```

### Others

#### .env

```
API_GATEWAY=***
API_KEY=***

USERS=["Test"]

ADMIN_USERS=["Test"]
```

API_GATEWAY:
The url/IP pointing to your API Gateway.

API_KEY:
The same key used in your API Gateway.

USERS:
All users that use the app.

ADMIN_USERS:
Admin users that can access private views.

## Commands

Install all packages
```bash
yarn install
```

Run locally (same Wi-Fi). Open with Expo Go or simulator.
```bash
yarn start
```

Run via tunnel (different network). Works anywhere.
```bash
yarn tunnel
```

Generate all model and contract types with:
```bash
yarn generate
```

## Structure

All code lives in `src/`. How it looks and moves is described in [DESIGN.md](./DESIGN.md).

```
src/
├── app/          The screens. Expo Router makes a route of every file, so only screens and layouts go here.
├── features/     One folder per part of the app: shopping-list, recipes, weekly, settings, assistant, ...
├── components/   Building blocks that know nothing about a feature: buttons, inputs, sheets, the mascot.
├── hooks/        Hooks that several features use.
├── lib/          Helpers without UI: requests to the API gateway, storage on the phone, constants.
├── theme/        Colors, themes and design tokens. Components read them with `useThemes()`. Hidden drawer screens get a new theme a moment later (`ScreenTheme`).
└── types/        Shared types. `types/generated` comes from `yarn generate`: don't edit it by hand.
```

A feature holds everything it needs, and leaves out what it doesn't:

```
features/recipes/
├── components/        Its UI
├── hooks/             Its hooks (one or two may sit next to the folder instead)
├── api.ts             Its requests, made with `request()` from lib/http.ts
├── storage.ts         What it remembers on the phone
└── useRecipesStore.ts Its state that several screens share (zustand)
```

Some rules that keep it tidy:

- A screen in `app/` puts a feature together. Logic goes in the feature, not in the screen.
- `components`, `hooks` and `lib` never import from `features`. If a component needs a feature, it belongs in that feature.
- Import with `@/` (`src/`) or `@/assets/` (`assets/`), not with `../../`.
- Name a file after what it exports: `recipeCard.tsx` exports `RecipeCard`.

## How to add something

**A screen**: add a file to `src/app`, and an entry to `src/features/navigation/drawerEntries.ts` to show it in the drawer. Build the heavy parts once `useDrawerSettled()` is true and show a `ScreenPlaceholder` until then, so the drawer closes smoothly.
The floating header comes for free; start the content below it with `useHeaderInset()`.

**A request**: add the endpoint to the service, run `yarn generate` for the types, and add a function to the `api.ts` of the
feature. `request()` returns `null` when it fails and shows the error text you give it.

**A bottom sheet**: `const { sheetRef, open, close } = useBottomSheet()`, and give `sheetRef` to an `AppBottomSheet`.

**A setting**: add its key to `src/features/settings/storage.ts`, its state to `useSettingsStore.ts`, a row in
`components/`, and the row to `src/app/settings.tsx`.

**Something the assistant can do**: write an action in `src/features/assistant/actions` and add it to the list in `index.ts`
there. The tools, the prompt and the progress texts follow from it.

**A category**: add it to the products service and run `yarn generate`. TypeScript then points to the icon and the tint that
are missing.

**Release notes**: add them to `assets/updates.json`. The version of the app is the one at the top.

## Checks

```bash
npx tsc --noEmit
npx prettier --check src
```

After moving folders or changing `tsconfig.json` or `babel.config.js`, restart Metro with an empty cache:

```bash
npx expo start -c
```
