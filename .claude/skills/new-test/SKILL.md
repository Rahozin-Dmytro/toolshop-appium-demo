---
name: new-test
description: Use when asked to write, add or automate a test, cover a scenario/feature/bug with tests, or extend an existing spec in this WebdriverIO project.
---

# Write a new WebdriverIO test

Follow the steps in order. Do not skip step 1–2 even for "small" tests.

1. **Clarify the scenario.** One line: preconditions → action → expected result, plus tags. If the expected result is unknown, ask the user. If the case is already designed in `docs/test-cases.md` (skill `test-design`), take the scenario, title and tag from it.
2. **Reuse first.** Search `test/pageobjects`, `test/components`, `test/helpers` for what exists. Extend existing classes instead of creating parallel ones. Also search the specs for the same behaviour; extend the existing spec instead of duplicating coverage.
3. **Explore the real screen** on the emulator: `adb shell uiautomator dump` (or Appium Inspector) — only to read the view tree. Pick testIDs (`resource-id`), then content-desc. Note dynamic parts (loaders, modals that move with the keyboard, async lists) and the API request the screen sends (the app logs request URLs: `adb logcat -s ReactNativeJS`).
4. **Page Object.** Getters for elements via `byTestId()` / `byA11y()` / `byText()`, intent-named async methods, waits for dynamic states inside methods. Follow `test/pageobjects/ProductsPage.ts`.
5. **Spec** in `test/specs/<feature>/<name>.e2e.ts`, shape of `test/specs/catalog/catalog.e2e.ts`. Fresh app via `launchCleanApp()`, users and expected data via `test/helpers/api.ts`, not UI taps.
6. **Prove stability:** `npm run test:new -- <file>` must pass 3/3. On failure check the screenshot in Allure and the spec reporter log; see skill `fix-flaky-test`. If the app behaves differently from the expected result, do not change the assertion to match it: report the bug to the user. Once confirmed, register the bug in `docs/exploratory.md` §6 (next `TM-` id) and keep the correct expectation in `it.skip` with that id in the title, and show that it fails now and would pass after a correct fix.
7. **Prove it can fail:** on a temporary copy of the spec break the expected behaviour once (wrong expected value, app state changed via `adb`/`mobile:` commands, or `it.skip` removed) and run it. It must fail on its own assertion with a clear message. Delete the copy. Details: `.claude/rules/specs.md`.
8. **Quality gate:** `npm run check`.
9. **Review:** run subagent `test-reviewer` once for all new/changed tests. Pass the file list, the scenario from step 1 and the proof of failure. Fix valid findings, then repeat the stability proof, the failure proof for changed tests and `npm run check`. Re-run the reviewer only if assertions or test logic changed, at most once. Skip it for formatting or comment-only changes. Report rejected or open findings with the reason.
10. **Report** in 3–5 lines: files added/changed, scenario covered, how failure was proven, run command, assumptions/open questions (e.g. missing testIDs → propose adding `testID` to the RN component).

## Checklist before reporting

- [ ] Title: `should <result> when <condition> @tag`
- [ ] Every `it` has an `await expect(...)` via expect-webdriverio
- [ ] No `browser.pause`, no manual `expect(await el.isDisplayed())`, no XPath, no index-based lookup
- [ ] Every `waitUntil` has `timeoutMsg`
- [ ] Every absence assertion follows an anchor that the screen has rendered
- [ ] Seen failing on its own assertion when the behaviour is broken
- [ ] Reviewed by `test-reviewer`, valid findings fixed
- [ ] Independent: passes alone and in the full suite, in any order, creates its own state
