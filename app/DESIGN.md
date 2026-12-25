# Design: the garden look

The shopping list shares its visual language with Plouto: soft, warm and rounded, light-first, with one friendly mascot. Friendly, never childish: lists stay dense and fast to scan.

## Where values live

All paths are inside `src/`.

- Colors: `useThemes().vars` (`theme/useThemes.ts`). Never hardcode hex in components, except the mascot drawing and pure white/black on photos.
- Tokens: `theme/tokens.ts` (`DISPLAY_FONT`, `SPACING`, `BORDER_RADIUS_*`, `CARD_SHADOW`, `FLOAT_SHADOW`, `MOTION`, dock metrics).
- Primitives: `components/ui.tsx` (`Card`, `ScreenTitle`, `SectionTitle`, `DisplayText`, `PillButton`, `RoundButton`, `TintBadge`, `Chip`, `EmptyState`, `RowDivider`).
- Mascot: `components/mascot.tsx` (`Mascot`, animated) and `components/mascotArt.tsx` (`MascotArt`, static).

## Colors (`vars`)

| var                                                      | light                              | role                                                    |
| -------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------- |
| `backgroundColor`                                        | cream `#FBF7F0`                    | the ground of every screen and sheet                    |
| `surfaceColor`                                           | `#FFFFFF`                          | cards, rows, floating controls                          |
| `secondaryBackgroundColor`                               | `#F3EEE5`                          | quiet fills: inputs, chips, ghost buttons, pressed rows |
| `textColor` / `secondaryTextColor` / `tertiaryTextColor` | warm ink / muted / strong          | text                                                    |
| `borderColor`                                            | `#ECE5D8`                          | hairlines between rows inside one card                  |
| `accentColor` / `onAccentColor` / `accentSoftColor`      | garden green                       | the one action color, text on it, its soft field        |
| `dangerColor` / `dangerSoftColor`                        |                                    | delete only                                             |
| `tints.{mint,sky,lilac,butter,peach}` + `dots.*`         | pastel fields + solid swatches     | meaning, not decoration                                 |
| `cardShadow` / `floatShadow`                             | warm lift in light, `null` in dark | spread into a style array                               |
| `scrimColor`                                             | warm ink / black                   | dims the screen behind dialogs and the open drawer      |

Tint jobs: **mint** = the shopping list / done / success; **butter** = weekly; **peach** = my recipes, warnings that aren't errors; **sky** = online recipes, info; **lilac** = search, the assistant, admin tools.

Dark and true-dark keep the same names, so `vars` is all a component needs.

## Type

- `DISPLAY_FONT` (SF Pro Rounded) for screen titles (32/800, -0.6 tracking), section titles (20/700), card headings, numbers, button labels (17/700) and the header pill.
- Body and labels stay on the system font (15–17 regular/500, muted 13–15).
- Sentence case everywhere. No uppercase eyebrow labels.

## Shape and depth

- Cards 24 (`BORDER_RADIUS_L`), hero cards and sheets 32 (`BORDER_RADIUS_XL`), inset tiles 18 (`BORDER_RADIUS_M`), badges 34 % of their size, pills fully round. Pair radii with `borderCurve: "continuous"`.
- Light: white cards on cream with `vars.cardShadow`; floating controls with `vars.floatShadow`. Tinted cards have no shadow. Dark: no shadows, depth is the tonal step.
- No borders on cards, no gradients, no glows.
- Floating controls (docked search bars and composers, FABs, the menu button, the header pill, round buttons over photos) are frosted glass via `LiquidGlassView`, like Plouto's tab bar: a blur with a warm ~85 % tint of the page color, a hairline rim and the float shadow. Solid surface on Android and with Reduce Transparency. Pass `tintColor` for a filled button (e.g. the accent FAB). Don't put `overflow: "hidden"` on it; the glass layer clips itself.
- Cards, rows and sheets stay solid: glass is only for things that float over content.

## Layout

- One column, 16 px side padding, 24 px between sections. Group rows inside one card with inset hairlines, not one card per row (product rows on the home list are the exception: they're the content).
- Every drawer screen has a floating header (menu button left, title pill right) drawn by `features/navigation/components/drawerScene.tsx`. Content starts below it via `useHeaderInset()`.
- The bottom dock (search bar / composer + round FABs) floats on solid surfaces with `floatShadow`; FABs are round, primary ones filled with the accent. Use `SearchBar` (`components/searchBar.tsx`) and `FloatingButton` (`components/floatingButton.tsx`) for them. Wrap it in `KeyboardDock` so it rides up with the keyboard, and give the list `automaticallyAdjustKeyboardInsets`. Inputs in sheets and modals use `KeyboardPadding`; don't use `KeyboardAvoidingView` (it lands after the keyboard). A sheet form with a floating button at the bottom uses `useRevealInput`, because the button rides up with the keyboard and would cover the input.

## Components

- Buttons: `PillButton` (primary filled accent, ghost quiet fill, danger soft red), 50 pt tall. `RoundButton` 44 pt for icon actions.
- Chips/segments: quiet `secondaryBackgroundColor` pill, selected = ink fill with background-colored text, or a white thumb on a pill track.
- Empty, loading-failed and welcome states: `EmptyState` with the mascot (`wave` for empty, `sad` for errors, `sleepy` for nothing-to-do, `happy` for done).
- Lists you fill in (recipe ingredients and steps): `RowsEditor`, one card with rows you type straight into, no filled boxes. Return adds the next row, a pasted list becomes rows, the grip reorders.
- Errors: a title that says what failed ("Couldn't save the recipe") and an explanation from `lib/errors.ts`. An empty screen shows `LoadError` with "Try again" (`useLoadError`), a form shows `FormError`, everything else gets `showError` from `lib/toast.ts`.
- Toasts: a tinted card (mint success, peach/red-soft error) with the small mascot. `showUndo` (butter, 6 seconds) for what one tap can bring back.
- Searching and filtering show it from the first letter: the magnifier in `SearchBar` becomes a spinner (`loading`) and skeletons replace the old results. Never leave old results under a new search.
- Never wait on purpose. A button is busy only while the server is, the sheet closes as soon as it is done, and deleting happens at once with an undo.
- Offline: the list keeps working (`features/shopping-list/sync`). No warnings while someone uses it, only a quiet "Offline" next to the product count.
- Cooking mode: `StartCooking` (`features/cooking`) on every recipe with steps. One big step per page, the times in the text wear the accent and start a timer. Running timers are mint, done ones butter. From iOS 26 they are real iPhone timers (`modules/kitchen-timer`, with the lock screen countdown in `targets/cooking-timer`); everywhere else a notification rings.
- Inputs with a send button: always `Composer` (`components/inputs/composer.tsx`). The send button is the accent, softer while there is nothing to send, never grey.
- Product suggestions: `SuggestionPill` (`features/suggestions/components`), glass above the composer and quiet inside the empty state. One tap adds the product; what belongs to today wears the accent.
- Color picking: `ColorPicker` (`components/color-picker`): a live preview, ready-made colors (`COLOR_PRESETS`), then a shade area and hue bar.
- Custom themes: `theme/customTheme.ts` makes a whole palette from a background, an accent and optionally a card color, and keeps text and buttons readable. Use `isLight`/`appearance` from `useThemes()`, never compare `theme` with `"light"`.
- Settings dialogs: `SettingsModal`, a floating card that slides up from the bottom edge and can be dragged down. No fades.
- Recipe filters: `FilterSheet` (`features/recipes/components/filter`). One tap per choice, nothing to type; long lists swipe sideways (`OptionRows`), picked choices turn ink, and the button counts the recipes that are left.
- Bottom sheets: `AppBottomSheet` with `useBottomSheet()` (`components/bottom-sheet`), cream background, 32 corners, a rounded title at the top.
- Icons: lucide at strokeWidth ~2.2, or SF Symbols via `expo-symbols`. Never emoji or unicode glyphs as icons.

## Mascot

A round shopping bag with leek leaves and a baguette poking out. One mascot only. Moods map to state: `calm`, `happy`, `wave` (greetings, empty), `cheer` (rare celebrations: list emptied, recipe saved), `thinking` (assistant working), `sleepy` (nothing here), `sad` (something failed; gentle, never scolding). It breathes, blinks, sways and reacts to taps; all motion stops under Reduce Motion, and while its screen or sheet is out of sight (`VisibleContext`). Under 40 pt use `MiniMascot`, which moves as one drawing. Decorative to VoiceOver unless given a `label`.

## Motion

Reanimated only; animate `transform` and `opacity`. Springs `{ duration: 400, dampingRatio: 1 }` / `{ duration: 300, dampingRatio: 0.8 }`; ease-out `Easing.bezier(0.23, 1, 0.32, 1)`. Press feedback is global through pressto (scale 0.95, soft haptic). No `Easing.in` on UI. Use `.get()` / `.set()` on shared values. Opening a recipe is the one shared transition: its photo and title fly from the card to the page and back (`components/photo-flight`), the rest fades. Pages that open from elsewhere slide in and out like the system does. A recipe page shows what the list knows at once; the rest rises in from top to bottom (`RecipeBody`), and grey shapes only show when it takes longer. Content under tabs (menu, segments, list styles) fades in `MOTION.state` and only the indicator slides. Behind a sheet the page steps back to 92% (`SheetBackdrop`).

## Don'ts

- No second accent color, no gradients, no card borders, no uppercase labels. Glass only on floating controls.
- Don't hardcode colors or font sizes that a token covers.
- The mascot never scolds and never appears more than once per screen.
