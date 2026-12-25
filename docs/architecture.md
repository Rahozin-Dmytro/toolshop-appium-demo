# Architecture

How the suite is built: where things live, how a test gets its app state, how CI runs it, the AI layer and the
security rules.

## What is inside

| Path                                             | What it shows                                                                                                             |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| `test/specs/auth/`                               | Sign-in through the drawer with a user created via the API, a wrong password, logout; TM-001 in `it.skip`                 |
| `test/specs/catalog/`                            | Search, Filter & Sort and product details checked against the whole API catalog; TM-002 – TM-004 in `it.skip`             |
| `test/specs/cart/`                               | Line prices and totals in whole cents, swipe to remove, a cart across restart and sign-in; TM-009, TM-010 in `it.skip`    |
| `test/specs/checkout/`                           | An order read back from the API, a guest asked to sign in, Validate in airplane mode; TM-011, TM-012 in `it.skip`         |
| `test/specs/account/`                            | Invoices with number and total, favorites added in the details and removed by swipe; TM-016 (time zone) in `it.skip`      |
| `test/pageobjects/`, `test/components/`          | One page object per screen; shared parts (header, drawer, quantity stepper, swipe-to-remove row) composed into screens    |
| `test/helpers/`                                  | Selectors, app state (`launchCleanApp`, `seedCart`, `loginViaUi`), API setup and expected data, device time, Allure links |
| `test/matchers/productList.ts`                   | `toListProducts`: checks a list longer than the screen by scrolling it, as one auto-waiting assertion                     |
| `docs/test-cases.md`, `docs/exploratory.md`      | Test design with a requirement per case; app and API facts, locator map, bug registry, web bugs checked on mobile         |
| `.github/workflows/`, `scripts/`, `allurerc.mjs` | CI (checks, secret scan, emulator shards), the APK download, the start window, the Allure report setup                    |
| `CLAUDE.md`, `AGENTS.md`, `.claude/`             | Rules, skills, reviewer subagent and hooks for the AI agent                                                               |

## App state: every test starts from a clean app

The cart, the session token and the favorites state live on the device, and the app has no screen deep links. So:

- **`launchCleanApp`** clears the app data before every test. It sends the app Home, stops it, clears it and starts it
  again: clearing an app whose window still animates out made Android kill the freshly started app in about 1 launch of
  40 (the [launch race](exploratory.md#launch-race-investigated-2026-12-14); its trigger showed in logcat in 16 of 30
  sessions before the fix, in 0 of 30 after).
- **Users** are created through the API for each test (`createUser`, `@example.com`); the shared database is wiped
  every hour, so nothing is seeded once and reused. A signed-in state is reached through the UI (`loginViaUi`): a
  token written into the app's storage made every request answer 401.
- **The cart** has no API in v4: `seedCart` writes it straight into the app's AsyncStorage (SQLite) through `su`, which
  the Google APIs emulator image has. A test taps through the catalog only when adding is the behaviour it checks.
- **Orders and favorites** come from the API (`placeOrder`, `addFavorite`): the same requests the app sends.
- **Expected data** (names, prices, totals) is read from the API in the test, never hardcoded: the database is shared
  with everyone and reset every hour.

## Locators

React Native `testID` is the Android `resource-id` without the package prefix, so the session sets
`disableIdLocatorAutocompletion`. The order is `byTestId()` → `byA11y()` (content-desc) → `byText()` for native dialogs,
all in `test/helpers/selectors.ts`; no XPath and no index. Repeated ids are looked up inside a row found by its content
(a cart line by its label, an invoice by `invoice-item-<number>`). Product cards are a flat tree, so a product is added
and favorited from its details, where the ids are unique. Every locator was read from the real screen with
`uiautomator dump`; the map is in [exploratory.md §4](exploratory.md#4-locator-map).

## CI

One workflow, `ci.yml`, for every pull request, on `main` after a merge, daily and on demand. Its jobs are a chain: the
cheap checks stop the expensive ones.

- **Check**: `npm run check` (ESLint, `tsc`, Prettier).
- **Secret scan**: gitleaks over the whole git history, the image pinned by digest.
- **E2E**: the suite on Android emulators, only when both jobs above are green. Two shards (WDIO `--shard`), each on its
  own runner with one Google APIs x86_64 emulator started from a cached snapshot, in the time zone Europe/Kyiv. The
  shards start only between :10 and :45 UTC, clear of the hourly wipe of the shared database
  (`scripts/wait-outside-db-reset.sh`). No retries: a test that fails once fails the run.
- **Report**: one Allure report from both shards, also when tests failed: a single self-contained `index.html` (it opens
  from disk too), published to GitHub Pages from `main`. It keeps the history of the last 30 runs, links every case and
  bug id to these docs, and groups failures of the shared API under `Shared API down or reset`. A failed test or hook
  (`beforeEach` included) carries logcat, the page source and a screenshot (`test/helpers/failureEvidence.ts`).
- Every third-party action is pinned to a commit SHA; jobs get read-only permissions, and only the Pages job may deploy.

## AI layer

The rules for Claude Code work in 3 layers (see the [README](../README.md#how-the-rules-work-3-layers)):

- **Context**: `CLAUDE.md` (imports `AGENTS.md`) in every session; `.claude/rules/*.md` load for matching files;
  skills `new-test`, `fix-flaky-test` and `project-audit`; the read-only reviewer subagent `test-reviewer`.
- **Enforcement**: hooks in `.claude/settings.json`. Before a write, `guard-patterns.mjs` blocks the patterns of
  `forbidden-patterns.json` (`browser.pause`, `.only`, `@ts-ignore`, `eslint-disable`, manual `expect(await …)`, fixed
  delays) and asks before config files change;
  after an edit, `lint-on-edit.mjs` runs Prettier and ESLint on the file; before Claude may finish,
  `typecheck-on-stop.mjs` runs `tsc` (blocks once).
- ESLint catches these patterns without Claude too, and `eslint-disable` comments have no effect (`noInlineConfig`):
  `npm run check` runs locally and in CI. Mocha's `forbidOnly` fails a run that still has an `.only`.

## Security

- `AGENTS.md`: rules for any AI agent: env values only from `config/env.ts`, never read `.env*`, `.auth/`,
  `storageState*.json` or `*.har`, never print environment variables, synthetic test data only.
- `.claude/settings.json` → `permissions.deny` blocks Claude's file-read tool on the same files (except
  `.env.example`); `.cursorignore` keeps them away from Cursor; `.gitignore` keeps them, results and the APK out of git.
- `.env.example` holds only public values: the demo API, the APK URL with its SHA-256, the emulator name. No secrets
  are needed anywhere, CI included.
- `npm run app:fetch` refuses an APK whose SHA-256 differs from `.env.example` and deletes the file.
- Test users are synthetic (`qa-<uuid>@example.com`, generated passwords) and live until the next hourly wipe.
