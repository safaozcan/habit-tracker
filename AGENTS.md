This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

This project uses npm (`package-lock.json`):

```bash
npm ci                                  # clean install from the lockfile
npm test                                # all Jest tests
npm test -- src/__tests__/goals.test.ts # one test file
```

On Windows PowerShell, if script execution is blocked, use `npx.cmd` and `npm.cmd` instead of `npx` and `npm`.

## Definition of done

- Typecheck, lint, `npm test` and `npx expo-doctor` pass before you open a PR. CI (`.github/workflows/kontroller.yml`) runs the same four.
- New or changed logic has a test in `src/__tests__/`.
- Never claim a check you did not run. If the change was not tried on a phone, say so in the PR and list what to look at under "Telefonda bakılacaklar". A browser build does not count as a phone.

## Branches and PRs

- Never commit to `main`. Start a short-lived branch from the latest `main`: `ozellik/...`, `duzeltme/...` or `altyapi/...`, unless your environment assigns a branch name.
- One change per PR, kept small. Fill in `.github/pull_request_template.md`.
- Merge only when the owner asks, with squash merge. When PRs depend on each other, merge them in order and update the next one from `main` before merging it.
- Ask the owner before adding a new package.

## Project map

`README.md` ("Klasörler") has the longer list.

- `src/app/`: screens. `(tabs)/index.tsx` is Today, `(tabs)/ozet.tsx` Summary, `(tabs)/ayarlar.tsx` Settings, `gecmis/[id].tsx` a habit's history, `paletler.tsx` color palettes.
- `src/templates.ts`: habit detail types and their fields. `src/DetailSheet.tsx` draws the entry form from them.
- `src/presets.ts`: ready-made habits.
- `src/HabitCharts.tsx`: entry point for charts. Chart data is in `src/charts.ts`; detail types with their own charts use `src/*Charts.tsx` (Workout, Move, Session, Sleep, Savings). Charts are our own components on `react-native-svg`.
- `src/HabitsContext.tsx`: shared state and saving. `src/storage.ts`: data format and migration of old records.
- `src/i18n/`: translations.

## Conventions

- Turkish is the main interface language. Never hardcode visible text: add the key to both `src/i18n/locales/tr.json` and `en.json`.
- Interface text is short, fits on one line and stays positive. Tests check much of this (`hardcodedText`, `locales`, `singleLine`, `positiveText`).
- Do not use `Intl` in app code; Hermes on iPhone supports it only partly. Use `src/dates.ts` and `src/amount.ts`.
- Identifiers and component file names are in English; code comments, test names, commit messages and PR text are in Turkish. Route files have Turkish names.
- Habit data exists only on the user's phone. When its format changes, convert old records in `src/storage.ts` and test the conversion.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
