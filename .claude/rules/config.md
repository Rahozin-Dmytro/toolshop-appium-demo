---
paths:
  - 'wdio.conf.ts'
  - 'config/**/*.ts'
---

# Runner config

- One `wdio.conf.ts`; environment differences only via env variables in `config/env.ts`, never by editing values.
- `waitforTimeout` stays 10s; do not raise global timeouts to fix one slow test — wait for the specific condition.
- No `specFileRetries`, locally or in CI (`.github/workflows/e2e.yml`): a spec that fails once is a bug to find, and a
  retry would hide it.
- On failure `afterTest` and `afterHook` (a failed `beforeEach` reaches only the second) call `attachFailureEvidence`:
  the end of the device log (logcat), the page source (the tree UiAutomator2 sees, which can differ from the screen)
  and a screenshot; keep Allure `outputDir: 'allure-results'`.
- `forbidOnly: true` stays: a forgotten `.only` must fail the run, not skip the other tests of its file.
- One emulator = `maxInstances: 1`. A new device/OS version = new entry in `capabilities`, sharing the same `appium:*` options.
- Session creation includes an emulator cold boot and the UiAutomator2 server install: only `appium:avd*`/install
  timeouts and `connectionRetryTimeout` cover that, never `waitforTimeout`.
- `'appium:settings': { disableIdLocatorAutocompletion: true }` stays: React Native testIDs are bare resource-ids.
- `'appium:disableWindowAnimation': true` stays: with animations on, `clearApp` could leave Android killing the freshly
  launched app (launch race, `docs/exploratory.md` §5).
- The APK path comes from `APP_PATH`; `onPrepare` fails fast when the file is missing (`npm run app:fetch`).
