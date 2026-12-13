# Appium mobile automation (Android, WebdriverIO + Mocha + Allure)

Appium 3 (UiAutomator2) + WebdriverIO v9 + Mocha + TypeScript + Allure, with rules for Claude Code that are **enforced**,
not just written down. The app under test is **Toolshop** — the React Native demo app by
[Testsmith](https://practicesoftwaretesting.com) — running against its public API v4.

## Prerequisites

- Node.js `22.24.0` (see `.nvmrc`; WebdriverIO 9.33 needs `>=22.23.4`, the project pins the 22.x line)
- JDK 17+ with `JAVA_HOME` set, Android SDK with `ANDROID_HOME` set (`platform-tools`, `emulator`, `cmdline-tools`)
- An Android emulator (arm64 on Apple Silicon):

```bash
sdkmanager "system-images;android-34;google_apis;arm64-v8a"
avdmanager create avd -n Toolshop_API_34_ARM64 -k "system-images;android-34;google_apis;arm64-v8a" -d pixel_7
```

Appium, the UiAutomator2 driver and the WDIO Appium service are project `devDependencies`: no global installs.

## Setup

```bash
cp .env.example .env
npm install
npm run app:fetch            # downloads the APK to apps/ and verifies its SHA-256
npm run check && npm run test:smoke
```

The Appium service starts Appium; Appium boots the AVD named in `ANDROID_AVD` (or reuses it when it is already running).
`HEADLESS=true` in `.env` runs the emulator without a window.

## Test data and the shared backend

The API v4 database is public and wiped about once an hour. Tests therefore read expected names and prices from the
API and assert only their own data; tests that need an account will create their own user via the API. Every test
starts from a clean app (`mobile: clearApp`), because the cart and the session live on the device.

## How the rules work (3 layers)

| Layer               | Files                                                            | When it acts                                                                                                                |
| ------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Context (short)     | `CLAUDE.md`                                                      | Every session: commands, structure, 10 golden rules, canonical examples                                                     |
| Context (on demand) | `.claude/rules/*.md` (path-scoped), `.claude/skills/*`           | Rules load when Claude opens matching files; skills load for "write a test" / "fix flaky test"                              |
| Enforcement         | `eslint.config.mjs`, `.claude/settings.json` + `.claude/hooks/*` | Hooks block forbidden patterns before writing, lint every edited file, type-check when Claude tries to finish (blocks once) |

ESLint also protects you without Claude: run `npm run check` locally or in CI.
Secrets: `.github/workflows/secret-scan.yml` runs gitleaks over the whole git history in every pull request and push to `main`.

## Commands

`npm run app:fetch` · `npm test` · `npm run test:smoke` · `npm run test:spec -- <file>` · `npm run test:new -- <file>` · `npm run check` · `npm run report`

## App ownership

The Toolshop app (APK) and its backend belong to Testsmith and are not part of this repository: the APK is downloaded
at setup time and never committed.
