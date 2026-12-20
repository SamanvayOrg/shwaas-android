# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Node version is pinned in `.nvmrc` (24.4.1; Expo SDK 58 needs Node 22.13+ or 24.3+).

```bash
npx expo start                 # Start dev server
npm run android                # expo run:android (native build on device/emulator)
npm run ios                    # expo run:ios
npm run check                  # Typecheck, lint and tests, as run by CI on every PR
npm run typecheck              # tsc, compared with typecheck-baseline.json
npm run lint                   # eslint on the whole repo, including the layering rules in eslint.config.js
npm test -- --watchAll=false   # Run Jest once (npm test alone runs in watch mode)
npm test -- --watchAll=false domain/questionModel.test.ts   # Run a single test file
npm test -- --watchAll=false -t "test name"                 # Run tests matching a name
maestro test .maestro          # End-to-end flows against an installed release build (see .maestro/README.md)
```

EAS builds (profiles in `eas.json`):
```bash
eas build --profile development --platform android
eas build --profile preview --platform android
eas build --profile production --platform android
```

## Architecture

**Shwaas** is a React Native / Expo (SDK 58, RN 0.88) app that lets semiliterate field workers screen a patient for pneumonia risk (expanding to other ailments). The worker answers a sequence of questions and gets a recommendation: not useful, admit to hospital, refer to district hospital, refer to doctor, or manage at home.

Libraries: Expo Router (file-based routing in `app/`, Stack navigator in `app/_layout.tsx`), Jotai for state, React Native Paper v5 for UI, i18next/react-i18next for translations, lodash.

### Screen flow
`app/index.tsx` is the hub: its bottom button routes to the first unfinished step based on persisted settings (`language.tsx`, which returns to index, then `disclaimer.tsx`, then `questionnaire.tsx`). The questionnaire ends at `recommendations.tsx`. `components/Menu.tsx` links to language and `about.tsx`.

### Question model (`domain/`)
Each question is a module under `domain/questions/{common,adult,child}/` exporting a `Question` (`domain/Question.ts`):
- `key`/`label`: the answer key in the form and the i18n key for the question text
- `type`: one of the types in `domain/questionTypes/QuestionType.ts` (boolean, numeric, singleChoice, multichoice, age, breathCount, timer, information)
- `show(form)`: whether the question is visible given current answers (branching)
- `output(form)`: returns `{weight, message}`, where weight is `green | yellow | red | black` (`domain/questions/utils.ts` has helpers such as `alwaysShow`, `alwaysGreen`, `redIfTrue`)
- optional `optionImages` / `commonImage`

Question order comes from the arrays in `commonQuestions.ts`, `adultQuestions.ts` and `childQuestions.ts`. To add a question, create its module and add it to the relevant array, plus translation keys in every locale.

`domain/questionModel.ts` drives everything:
- **Adult vs. child**: `age` is stored in **months**. `age > 144` (over 12 years) uses common + adult questions; otherwise common + child questions (`domain/ageTypes.ts` uses the same cutoff).
- `visibleQuestions(form)` filters the flow by each question's `show`. `removeAnswersNotInQuestionList` drops answers to questions that became hidden after an earlier answer changed.
- `getRecommendation`: any black output → NotUseful; any red → AdmitInHospital; otherwise count yellows (excluding blood-sugar questions fbs/pp2bs/rbs/hba1c, plus certain comorbidities): 0 → ManageAtHome, ≤3 → ReferToDoctor, >3 → ReferToDistrictHospital. Recommendation types are age-specific (`domain/recommendations/`).
- `domain/validation.ts` checks that questions are well formed (key, label, type, options, show, output, unique keys). It logs `console.error` at module load, and `domain/questionRules.test.ts` fails on the same problems. That test also checks that every question can be reached, outputs a valid weight and has English text.

### Nutrition calculator
`app/nutrition.tsx` shows a self-contained HTML child and adult nutrition calculator (ICMR-NIN Annexure V food groups, calories and protein for all ages) in a `react-native-webview`. The source is `assets/nutrition/nutrition-calculator.html`; `components/nutrition/nutritionHtml.ts` is generated from it by `npm run build:nutrition` and a Jest test fails if they differ. The screen sets `window.EMBEDDED` (skips the page's own welcome screen) and `window.APP_LANG` (English or Hindi, from `languageAtom`), and the page posts `"exit"` when its back button has nothing left to go back to. It is separate from the questionnaire flow and does not use `formAtom`.

### State (`atoms/`)
- `atoms/form.ts`: `formAtom` (answer map) and `currentQuestionKeyAtom`, plus write-only action atoms (`setValueAction`, `goToNextQuestionAction`, `goToPreviousQuestionAction`, `goToChosenQuestionAction`, `startOverAction`) that call into `questionModel`.
- `atoms/settings.ts`: language and disclaimer acceptance, persisted via `atomWithStorage` + AsyncStorage. `components/LanguageSelection.tsx` sets the atom and calls `i18n.changeLanguage()`.
- `atoms/recommendations.ts`: plain atom that `app/questionnaire.tsx` sets (from `getRecommendation`) when the last question is answered, and `app/recommendations.tsx` reads.
- `atoms/atomStore.ts`: shared Jotai store.

### UI
`components/questions/Question.tsx` dispatches to a per-type component (`BooleanQuestion`, `NumericQuestion`, etc.) built on `QuestionBase`. Shared layout pieces are in `components/common/`.

### i18n
Initialized in `i18n/index.ts`. Translations are `i18n/locales/<locale>/translation.json` for `en, hi_IN, kn_IN, te_IN, bn_In, ta_IN, mr, ml` (note Bengali is `bn_In`). Question labels, option values and output messages are translation keys, so new keys must be added to every locale.

### Layering
Enforced by `eslint.config.js`:
- `domain/` imports no UI or state library and no other layer. It may use `i18next` and `constants/`.
- `atoms/` imports `domain/` only.
- `components/` and `hooks/` do not import from `app/`, and may import only `visibleQuestions` from `domain/questionModel`.
- Screens and components read `formAtom` and `currentQuestionKeyAtom` with `useAtomValue`, and change them through the action atoms.

### Known problems recorded by the checks
Existing problems are listed so that CI blocks new ones. These lists should only shrink:
- `typecheck-baseline.json`: type errors per file. After fixing some, run `npm run typecheck -- --update`.
- `eslint-suppressions.json`: after fixing some, run `npx eslint . --prune-suppressions`.
- `i18n/untranslatedKeys.json`: blank text per locale.
- `KNOWN_*` lists in `domain/questionRules.test.ts`: question bugs. Fixing one can change a patient's recommendation, so it needs clinical review.

### Path alias
`@/*` maps to the repo root (`tsconfig.json`).
