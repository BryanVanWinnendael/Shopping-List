# Shopping List - App

The iPhone app, made with Expo and React Native.

## Start

1. Start the [services](../services/README.md#run-locally).
2. Copy `.env.example` to `.env` and fill it in, see below.
3. Install the packages and start the app. Open it with Expo Go, on the same Wi-Fi.

```bash
yarn install
yarn start
```

## Settings

All of them go in `.env`. For the builds, also add the ones marked with ✓ to the environment variables of your project on
[expo.dev](https://expo.dev), because `.env` isn't in the repository.

| Name | Builds | |
| --- | --- | --- |
| `API_GATEWAY` | ✓ | Address of the API gateway, ending with `/api`. Locally, use the IP address of your computer. |
| `API_KEY` | ✓ | The same token as `API_TOKEN` of the API gateway. |
| `USERS` | ✓ | Everybody who uses the app, like `["Test"]`. |
| `ADMIN_USERS` | ✓ | Who also sees the logs and categories. |
| `*_DEV` | | Firebase, only for development. See below. |
| `EXPO_*` | | Apple, only to build from your computer. See below. |

### Firebase

1. Create a project with a Realtime Database, and turn on _Anonymous_ in Authentication → Sign-in method.
2. Copy the `*_DEV` values from Project settings → General → Your apps. Use another database than the real one here, so you can
   try things out.
3. For the builds, download `GoogleService-Info.plist` and add it to expo.dev as the file variable `GOOGLE_SERVICES_PLIST`.
   The app reads the address and keys of the real database from it.

### Apple

The workflows on GitHub need these as [secrets](../README.md#secrets-for-github-actions). In `.env` you only need them to build
from your computer.

| Name | Where to find it |
| --- | --- |
| `EXPO_ASC_KEY_ID` | App Store Connect → Users and Access → Integrations. Create a key there, and download its `.p8` file. |
| `EXPO_ASC_ISSUER_ID` | On the same page, above the keys. |
| `EXPO_APPLE_TEAM_ID` | [Membership details](https://developer.apple.com/account#MembershipDetailsCard) |
| `EXPO_APPLE_TEAM_TYPE` | `INDIVIDUAL` or `COMPANY_OR_ORGANIZATION` |
| `EXPO_APPLE_ID` | Email address of your Apple Developer account |

The app and its timer on the lock screen (`targets/cooking-timer`) are each signed. The workflows can't set that up, so do it
once from your computer, and again after adding a target:

```bash
npx eas credentials:configure-build -p ios -e production
```

## Commands

| Command | |
| --- | --- |
| `yarn start` | Starts the app for phones on the same Wi-Fi. |
| `yarn tunnel` | Starts it for phones on another network. |
| `yarn test` | Runs the tests. |
| `yarn lint` | Looks for mistakes in the code. |
| `yarn generate` | Makes the types again after a change in `services/shared`. |

## Example data

For screenshots, or to try things out without touching your own data. In `services`, start the services with files of their own
(Windows only):

```bash
./run-demo.bat
```

Then fill them from the `app` folder. This also replaces the shopping list in the Firebase database for development.

```bash
node scripts/demo-data.js        # everything, once
node scripts/demo-data.js list   # the list again
node scripts/demo-data.js empty  # an empty list, which shows the suggestions
node scripts/demo-data.js logs   # tidy logs again
```

## Structure

The code lives in `src/`. How it looks and moves is described in [DESIGN.md](./DESIGN.md).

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

Next to it:

- `targets/cooking-timer`: the timer on the lock screen, in Swift. `modules/kitchen-timer` starts it from the app.
- `modules/on-device-ai`: lets the assistant use the AI model of the iPhone. Expo Go has neither of these modules.
- `scripts/babel-lucide.js`: puts only the icons in the app that it uses.
- `assets/updates.json`: the release notes, and the version of the app.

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
