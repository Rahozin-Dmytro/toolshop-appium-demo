---
name: fix-flaky-test
description: Use when a WebdriverIO test is flaky, fails only sometimes, only in CI, only in parallel, or times out, and the user wants it stabilized or the root cause found.
---

# Stabilize a flaky WebdriverIO test

Never "fix" by adding `browser.pause`, raising `waitforTimeout`, adding retries, or tapping by screen coordinates instead of the element. Find the cause.
Never weaken or remove an assertion to make the test pass. If the expected result itself is wrong, stop and ask the user.

1. **Reproduce:** `npm run test:spec -- <file> --repeat 10` (WDIO `--repeat` runs the spec N times). Then run the full suite: passing alone but failing together → shared state.
2. **Collect evidence:** spec reporter output (which command failed, with which selector), failure screenshot in Allure (`npm run report`), `logs/appium.log`, app request log (`adb logcat -s ReactNativeJS`), `logLevel: 'info'` for one local run if needed.
3. **Match the root cause:**

| Symptom                          | Typical cause                                    | Fix                                                                                                |
| -------------------------------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `element click intercepted`      | Overlay/animation/toast covers the element       | Wait for the overlay to disappear (`waitForDisplayed({ reverse: true })`), then `waitForDisplayed` |
| `stale element reference`        | Element stored in a variable across re-render    | Use getters (`get el() { return $(...) }`), re-query after actions                                 |
| Assertion on old text            | `getText()` read before update + `expect(value)` | `await expect(el).toHaveText(...)` (auto-wait)                                                     |
| Wrong element selected           | Selector matches several elements / index-based  | Scope to the card found by content, unique `testID`                                                |
| Fails only in parallel           | Shared user/data                                 | Unique data per spec, separate accounts                                                            |
| Fails only in CI                 | Slower headless emulator, cold boot              | Wait for states not timings; same AVD image and screen size as locally                             |
| Tap lands on the wrong element   | Modal/picker moved when the keyboard opened      | Re-query after the keyboard state changes, `waitForDisplayed` on the target before tapping         |
| 401 for a user made minutes ago  | Shared public database was reset (hourly)        | Not a test bug: report it; keep tests short and create users per test                              |
| `waitUntil` timeout without info | Condition unclear                                | Add precise `timeoutMsg`, check the condition really changes                                       |

4. **Fix in the right layer:** selectors/waits → Page Object; data collisions → helpers; app bug → tell the user, skip only with a bug id from `docs/exploratory.md` §6.
5. **Prove it:** 10/10 repeats green, then `npm run check`.
6. If test logic or assertions changed, prove the test can still fail (see `.claude/rules/`). **Review:** run subagent `test-reviewer` once for all new/changed tests. Pass the file list, the scenario the test covers and the proof of failure. Fix valid findings, then repeat the stability proof, the failure proof for changed tests and `npm run check`. Re-run the reviewer only if assertions or test logic changed, at most once. Skip it for formatting or comment-only changes. Report rejected or open findings with the reason.
7. **Report:** root cause in one sentence, what changed, evidence (10/10).
