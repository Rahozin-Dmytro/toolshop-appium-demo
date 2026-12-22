# Appium + WebdriverIO mobile automation project (Android)

@AGENTS.md

Appium 3 (UiAutomator2) + WebdriverIO v9 + Mocha + TypeScript + Allure. App under test: Toolshop (React Native APK by
Testsmith) against the public API v4. Never use Playwright syntax in this repo.
Explore screens before picking locators: `adb shell uiautomator dump` or Appium Inspector. Never guess locators.
Detailed rules load automatically from `.claude/rules/` when you open matching files.
Workflows: skill `new-test` (write a test), skill `fix-flaky-test` (stabilize a test), skill `project-audit` (read-only
check of the whole repository and GitHub).
Review: subagent `test-reviewer` (after writing or changing a test, and on request).

## Commands

- `npm run app:fetch` — download the APK to `apps/` and verify its SHA-256 (run once, before tests)
- `npm test` — all specs · `npm run test:smoke` (`@smoke` in title)
- `npm run test:spec -- <file>` — one spec · `npm run test:new -- <file>` — same spec 3× (stability proof)
- `npm run check` — lint + typecheck + format check (must be green before you finish)
- `npm run report` — Allure report from `allure-results/`

Appium, the UiAutomator2 driver and the WDIO Appium service are project `devDependencies`; `@wdio/appium-service`
starts Appium, Appium boots the AVD from `ANDROID_AVD` (or reuses it when it is already running).

## Structure

```
config/env.ts            single source of env vars (fails fast if missing)
wdio.conf.ts             runner config: Android capabilities, Appium service, timeouts, reporters, hooks
scripts/fetch-app.ts     downloads the APK to apps/ (git-ignored) and refuses a wrong checksum
test/pageobjects/        one Page Object per screen: element getters + action methods, no assertions
test/components/         reusable UI parts (header, drawer) composed into screens
test/helpers/            selectors, app state (launchCleanApp), API helpers for setup and expected data
test/matchers/           custom expect matchers (toListProducts: a list longer than a screen); a spec imports the file
test/specs/<feature>/    *.e2e.ts specs
docs/architecture.md     how the suite is built: app state, locators, CI, AI layer, security
docs/test-cases.md       test design: case id, requirement, status, test title (every test calls testCase(id))
docs/exploratory.md      sessions, app/API facts, locator map, launch race, bug registry (TM-xxx)
.github/workflows/       check.yml: npm run check; e2e.yml: the suite on 2 emulator shards + Allure report; secret-scan.yml: gitleaks
```

## Golden rules (non-negotiable)

1. Test user-visible behaviour. One `it` = one behaviour; independent, any order, fresh app state per test.
2. Locators: `byTestId()` (RN testID = resource-id) → `byA11y()` (content-desc) → `byText()` (native dialogs/pickers).
   No XPath, no index-based (`.instance(n)`) or deep chains. Repeated testIDs: scope inside the card found by content.
3. Assertions only via `expect-webdriverio` (`await expect(el).toBeDisplayed()`) — they auto-wait. Never `browser.pause()`, never `expect(await el.isDisplayed())`.
4. Explicit waits only with a message: `waitForDisplayed`, `waitForEnabled`, `browser.waitUntil(fn, { timeoutMsg })`.
   `waitForClickable` is browser-only and throws in a native session.
5. Assertions live in specs. Page Objects return elements/values, never assert.
6. Preconditions through helpers (`launchCleanApp`, API), not by tapping through UI. Data unique per run.
   Exception: the app has no screen deep links, so a logged-in state = `createUser()` (API) + `loginViaUi(user)`
   (`test/helpers/session.ts`).
7. No `it.only`/`describe.only`, no `eslint-disable`, no `@ts-ignore`, no `any`. Every `await` is in place.
8. Every env value comes from `config/env.ts`. No secrets or URLs hardcoded.
9. Reuse before creating: search `test/` for an existing page object/helper first.
10. Flaky test = bug in the test or app. Find the root cause; never raise timeouts or add retries to hide it.

## Shared public backend

The API v4 database is shared with everyone: its users are wiped every hour at about :02 UTC, and the API has short
outages at other minutes too (docs/exploratory.md §3).
Read expected data (names, prices) from the API and assert only your own data. A test that needs an account creates
a fresh user via `createUser()` in `test/helpers/api.ts`.
A sudden 401 for a user created minutes ago means the database was reset: report it, do not retry it away.

## Canonical examples — copy these patterns

- Spec with clean app + expected data from API: `test/specs/catalog/catalog.e2e.ts`
- Page Object: `test/pageobjects/ProductsPage.ts` · Component: `test/components/Header.ts`
- Setup without UI: `test/helpers/session.ts` · API helpers: `test/helpers/api.ts`

## Definition of done

1. New/changed spec passes `npm run test:new -- <file>` (3/3); its case is in `docs/test-cases.md`.
2. Each new/changed spec was seen failing on its own assertion when the behaviour was broken (see `.claude/rules/specs.md`).
3. `npm run check` is green.
4. New/changed tests were reviewed by subagent `test-reviewer` (not needed for formatting or comment-only changes); valid findings are fixed.
5. Report: what changed, how to run, assumptions, anything left open.

## Enforced automatically (do not try to bypass)

- PreToolUse hook blocks forbidden patterns (`.claude/hooks/forbidden-patterns.json`) and asks before editing
  lint/ts/WDIO/hook configs. Hooks see only Claude's file tools (Write/Edit); whoever writes the code, ESLint in
  `npm run check` still catches `browser.pause`, `browser.debug`, `.only`, `@ts-ignore`, `any` and fixed delays
  through `setTimeout` in `test/`; `eslint-disable` comments have no effect and are reported.
- PostToolUse hook runs Prettier + ESLint on every edited `.ts`/`.js` file — fix every reported error before moving on.
  Markdown and JSON are not auto-formatted: `npm run check` includes `prettier --check .`.
- Stop hook runs `tsc` and sends you back once on type errors; it lets the second attempt through, so `npm run check` must still be green.
  If a rule blocks a legitimate case, stop and explain it to the user instead of working around it.
