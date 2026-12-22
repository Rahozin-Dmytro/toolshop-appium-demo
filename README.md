# Toolshop test automation — Appium mobile (Android)

[![E2E](https://github.com/Rahozin-Dmytro/toolshop-appium-demo/actions/workflows/e2e.yml/badge.svg)](https://github.com/Rahozin-Dmytro/toolshop-appium-demo/actions/workflows/e2e.yml)
[![Check](https://github.com/Rahozin-Dmytro/toolshop-appium-demo/actions/workflows/check.yml/badge.svg)](https://github.com/Rahozin-Dmytro/toolshop-appium-demo/actions/workflows/check.yml)

There are no retries, so one failed test turns the E2E badge red. Failures of the shared public API are grouped in the
[report](https://rahozin-dmytro.github.io/toolshop-appium-demo/) under "Shared API down or reset"; the failures whose
cause is not found yet are [described with their evidence](docs/exploratory.md#5-launch-and-timing).

Mobile UI tests for the **Toolshop** Android app — the React Native demo app by
[Testsmith](https://practicesoftwaretesting.com) — written with Appium 3 (UiAutomator2) + WebdriverIO 9 + Mocha +
TypeScript + Allure, and run on an Android emulator against the app's public API v4.

Companion to [toolshop-playwright-demo](https://github.com/Rahozin-Dmytro/toolshop-playwright-demo) (web UI + API of the
same product): the same test design, bug registry and AI layer, applied to a native app.

**[Latest test report](https://rahozin-dmytro.github.io/toolshop-appium-demo/)** (Allure, `main` branch) ·
[Architecture](docs/architecture.md) · [Test design](docs/test-cases.md) · [bug registry](docs/exploratory.md#6-bug-registry)

- 42 tests in 12 files: sign-in, sign-out, the catalog, search, filter and sort, product details, the cart, the
  checkout, invoices and favorites; 19 verified bugs (17 in the app, 2 in API v4), 9 of them kept as tests.
- **Skipped in the report means a known bug, on purpose.** A skipped test is `it.skip` (Mocha's counterpart of
  Playwright's `test.fixme`): it covers a verified app bug, keeps the correct expectation and turns green once the bug
  is fixed. The bug id is in its title.
- **AI-assisted, human-owned.** Claude Code writes the code; I decide what is tested and what is correct, set the
  rules it works under and approve every change ([how the work is split](#how-i-work-with-ai)). The rules are
  **enforced**, not just written down: path-scoped rules, workflow skills, a read-only reviewer subagent, and hooks that
  block forbidden patterns, lint every edit and type-check before the agent may finish.

## Start here (5 minutes)

- [`test/specs/auth/login.e2e.ts`](test/specs/auth/login.e2e.ts) — sign-in through the drawer with a user created via
  the API; a wrong password; the known bug TM-001 in `it.skip`.
- [`test/specs/catalog/filter-sort.e2e.ts`](test/specs/catalog/filter-sort.e2e.ts) — sort and filters checked against
  the whole API catalog, not against the endpoint the app calls (which ignores filters during a search, TM-003).
- [`test/helpers/session.ts`](test/helpers/session.ts) — a clean app for every test, and the launch race it avoids
  ([investigation](docs/exploratory.md#launch-race-investigated-2026-12-14)).
- [`docs/architecture.md`](docs/architecture.md) — how the suite gets its app state, locators, CI, the AI layer and
  security.
- [`docs/test-cases.md`](docs/test-cases.md) — test design: a requirement per case, traced to tests by id.
- [`docs/exploratory.md`](docs/exploratory.md) — app and API facts, locator map, bug registry.
- [`CLAUDE.md`](CLAUDE.md) and [`.claude/`](.claude) — the AI layer: rules, skills, reviewer subagent, hooks.

## How I work with AI

The suite is AI-assisted: Claude Code writes the code, and the decisions and the checks stay with me.

| I do                                                                                                                     | Claude Code does                                                                                                                                       |
| ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Choose the app, the stack and the scope: a spike before the first line of code, a few representative tests per feature   | Explores the screens on the emulator (`uiautomator dump`, logcat) and the API, and proposes locators and cases                                         |
| Decide what is correct: the expected result of every case, and whether a finding is a bug (19 registered, TM-001–TM-019) | Writes page objects, helpers, specs and docs under the rules                                                                                           |
| Set the rules it must follow: [`CLAUDE.md`](CLAUDE.md), path-scoped rules, the reviewer subagent, the blocking hooks     | Proves every new test can fail (seen red on its own assertion on a temporary copy), runs it 3 times in a row and `npm run check`                       |
| Review every change and approve every commit, pull request and merge; nothing reaches `main` without green CI            | Investigates on request and measures: the launch race (its trigger in logcat in 16 of 30 sessions, 0 of 30 after the fix), the hourly reset of the API |

Why it is safe to let an AI write the tests here: the rules are enforced by hooks, ESLint and CI, not left to the
agent's memory ([3 layers](#how-the-rules-work-3-layers)), and an independent read-only reviewer checks every new test.

## Bugs found

The full registry with steps and expected results: [`docs/exploratory.md` §6](docs/exploratory.md#6-bug-registry).
Findings of the first walkthrough get an id only after they are re-checked.

| ID     | Area            | What happens                                                                             |
| ------ | --------------- | ---------------------------------------------------------------------------------------- |
| TM-001 | Sign In         | A wrong password shows the raw API status `Unauthorized` instead of a readable error     |
| TM-002 | Search          | A search in the Products tab lists rentals (`crane`)                                     |
| TM-003 | Search          | A search ignores the chosen brand, category and sort                                     |
| TM-004 | Product details | A product with no stock can be added to the cart; no out-of-stock state                  |
| TM-005 | Filter & Sort   | Chip remove buttons and chosen options have no accessibility labels                      |
| TM-006 | Filter & Sort   | `No products found :(` flashes while the filtered list loads                             |
| TM-007 | Filter & Sort   | The brand list's search box reads `Search Categories...`                                 |
| TM-008 | Search          | On a short filtered list the keyboard of the search box closes right after it opens      |
| TM-009 | Cart            | The quantity of a cart line has no upper limit (the web app stops at 99)                 |
| TM-010 | Cart and logout | Logout keeps the cart, and the next user who signs in on the device gets it              |
| TM-011 | Payment         | Empty payment details pass the check, and the order goes through                         |
| TM-012 | Payment         | After a successful check, other details can be confirmed without a new check             |
| TM-013 | Payment         | Every payment method asks for a bank account name and number                             |
| TM-014 | API v4 / orders | The API stores the total and prices the client sends (an order for $0.01)                |
| TM-015 | API v4 / orders | The API takes the order's owner from the request body: orders for other users            |
| TM-016 | Invoices        | Order times are the server's UTC shown as local time, without a zone                     |
| TM-017 | Invoice details | The card or account number of an order is shown in full                                  |
| TM-018 | Products        | The heart of a card does not tell assistive technology whether the product is a favorite |
| TM-019 | Favorites       | Without network a tap on the heart does nothing and says nothing                         |

## Quick start

Requirements:

- Node.js `22.24.0` (see `.nvmrc`; WebdriverIO 9.33 needs `>=22.23.4`, the project pins the 22.x line)
- JDK 17+ with `JAVA_HOME` set, Android SDK with `ANDROID_HOME` set (`platform-tools`, `emulator`, `cmdline-tools`)
- An Android emulator with a Google APIs image (arm64 on Apple Silicon; on x86_64 use `x86_64` in both lines and set
  `ANDROID_AVD` in `.env` to your AVD name):

```bash
sdkmanager "system-images;android-34;google_apis;arm64-v8a"
avdmanager create avd -n Toolshop_API_34_ARM64 -k "system-images;android-34;google_apis;arm64-v8a" -d pixel_7
```

```bash
cp .env.example .env
npm ci
npm run app:fetch            # downloads the APK to apps/ and verifies its SHA-256
npm run check                # ESLint + tsc + Prettier
npm run test:smoke
```

Appium, the UiAutomator2 driver and the WDIO Appium service are project `devDependencies`: no global installs. The
Appium service starts Appium; Appium boots the AVD named in `ANDROID_AVD` (or reuses it when it is already running).
`HEADLESS=true` in `.env` runs the emulator without a window.

Commands: `npm test` · `npm run test:smoke` · `npm run test:spec -- <file>` · `npm run test:new -- <file>` (the same
spec 3 times) · `npm run check` · `npm run report` (Allure).

## Repository layout

```
config/env.ts          the only source of env values; fails fast when one is missing
wdio.conf.ts           capabilities, Appium service, timeouts, reporters, screenshot on failure
scripts/fetch-app.ts   downloads the APK and refuses a wrong SHA-256
test/pageobjects/      one page object per screen: elements and actions, no assertions
test/components/       shared UI parts: header, drawer, quantity stepper, swipe-to-remove row
test/helpers/          selectors, app state (clean launch, seeded cart, sign-in), API helpers, device time
test/matchers/         custom matcher for lists longer than a screen
test/specs/<feature>/  the specs: auth, catalog, cart, checkout, account
docs/                  test design (test-cases.md), exploratory notes and bug registry (exploratory.md)
.claude/               AI layer: rules, skills, reviewer subagent, hooks
```

## Troubleshooting

- `401 Unauthorized` for a user created minutes ago: the shared database was wiped (every hour at about :02 UTC).
  Run again after about :10.
- `seedCart` fails or the cart badge never shows: the emulator image has no `su`. Use a Google APIs image, not Google
  Play.
- No app window after launch, `root AccessibilityNodeInfo` timeouts: see the
  [launch race](docs/exploratory.md#launch-race-investigated-2026-12-14).
- Animations stay off after a run (the driver leaves `animator_duration_scale` at 0):
  `adb shell settings delete global animator_duration_scale`.
- ACC-02 needs a device time zone other than UTC; an emulator takes `-timezone Europe/Kyiv`.

## Test data and the shared backend

The app talks to the public API v4, hardcoded in the APK. Its database is shared with everyone and wiped about once an
hour, so every test that needs an account registers a fresh `@example.com` user through the API, and expected names
and prices are read from the API, never hardcoded. Every test starts from a clean app (`mobile: clearApp`), because the
cart and the session live on the device. The app has no screen deep links, so a signed-in state is reached through
the UI on top of the API-created user. API v4 has no cart, so a cart is written straight into the app's storage
(`seedCart`); that needs `su`, which the Google APIs emulator image above has (a Google Play image does not).

## CI

[`e2e.yml`](.github/workflows/e2e.yml) runs the whole suite on Android emulators for every pull request into `main`,
on `main` after a merge, daily and on demand: two shards, each on its own runner with one Google APIs x86_64 emulator (WDIO
`--shard`), then one Allure report from both: a single `index.html` (artifact `allure-report`, opens from disk), published
to [GitHub Pages](https://rahozin-dmytro.github.io/toolshop-appium-demo/) from `main`. No retries: a test that fails once fails the
run. The shards start only between :10 and :45 UTC, clear of the hourly reset of the shared database
([`scripts/wait-outside-db-reset.sh`](scripts/wait-outside-db-reset.sh)). The public API also has short outages at
other minutes: the report groups such failures under `Shared API down or reset`, and the run stays red. Only failures inside
a test are grouped: when a `beforeEach` fails, Allure shows the test as unknown, with the evidence on the hook. The report
keeps the history of the earlier runs (trend, each test's past results), and every case and bug id in it links to
[`docs/test-cases.md`](docs/test-cases.md) or the [bug registry](docs/exploratory.md#6-bug-registry).

[`check.yml`](.github/workflows/check.yml) runs lint, type and format checks, and
[`secret-scan.yml`](.github/workflows/secret-scan.yml) runs gitleaks over the whole git history, for every pull request
into `main` and again on `main` after the merge.

Last full local run: 2026-12-14, 33 passed and 9 skipped (known bugs) in 10 minutes, on the Android 14 arm64
emulator described above.

## How the rules work (3 layers)

| Layer               | Files                                                                                     | When it acts                                                                                                                  |
| ------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Context (short)     | `CLAUDE.md` (imports `AGENTS.md`)                                                         | Every session: commands, structure, 10 golden rules, canonical examples                                                       |
| Context (on demand) | `.claude/rules/*.md` (path-scoped), `.claude/skills/*`, `.claude/agents/test-reviewer.md` | Rules load when Claude opens matching files; skills load for "write a test" / "fix flaky test"; the reviewer checks new tests |
| Enforcement         | `eslint.config.mjs`, `.claude/settings.json` + `.claude/hooks/*`                          | Hooks block forbidden patterns before writing, lint every edited file, type-check when Claude tries to finish (blocks once)   |

ESLint also protects you without Claude: `npm run check` runs locally and in CI.

## App ownership

The Toolshop app (APK) and its backend belong to Testsmith and are not part of this repository: the APK is downloaded
at setup time and never committed.
