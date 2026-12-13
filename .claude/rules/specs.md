---
paths:
  - 'test/specs/**/*.ts'
---

# Writing specs (Mocha + expect-webdriverio)

- Structure: `describe('<Feature>')` → `it('should <result> when <condition> @smoke')`. Tags (`@smoke`, `@regression`) go at the end of the title; run with `--mochaOpts.grep @smoke`.
- Every `it` has at least one tag and at least one `await expect(...)`.
- Arrange (helpers/`beforeEach`) → Act (page object methods) → Assert (`expect` in the spec).
- Use arrow functions; never rely on Mocha `this`. Never set `this.retries()` inside a test.
- Data-driven cases: array of cases + `for...of` generating separate `it`s. No `if`/loops inside an `it`.
- Import `expect` from `@wdio/globals` explicitly; import page objects as singletons from `test/pageobjects`.
- Element arrays: `await expect($$(sel)).toBeElementsArrayOfSize(n)`; a specific item — by its content
  (`byA11y('View details for <name>')`, `byText('Credit Card')`, or a search loop in the Page Object), not by index.
- Expected data (names, prices, totals) comes from the API helpers, not hardcoded: the public database is shared and reset hourly.
- Steps for the Allure report: `await step('Add product', async () => { ... })` from `test/helpers/report.ts`.
- Every `it` starts with `await testCase('<ID>')` from `test/helpers/report.ts`; the case is described in `docs/test-cases.md`
  (same id, status, test title, tag). Update that table with every new or changed test.
- Known app bug: `it.skip` (the counterpart of Playwright's `test.fixme`) only for a bug registered in
  `docs/exploratory.md` §6: its id in the title (`[TM-001]`), `await knownBug('TM-001')` in the body, case status
  `skip`, and an explanation to the user. Mocha does not run a skipped body, so the title carries the id.
- Assertions of absence (`toBeDisplayed` with `not`, `toBeElementsArrayOfSize(0)`, `not.toExist`) need an anchor first:
  a positive assertion that the target screen has rendered. Without it they pass on a page that has not rendered yet.
- Prove every new or changed spec can fail: break the expected behaviour once on a temporary copy (wrong expected
  value, app state changed via `adb` or `mobile:` commands, removed `it.skip`) and confirm it
  fails **on its own assertion** with a clear message, not earlier for an unrelated reason. Delete the copy after.
  For `it.skip` bug specs also check the other side: a correct fix must turn them green.
  A spec that was never seen red is unproven.

```ts
// BAD                                         // GOOD
await browser.pause(2000);
await expect(cartPage.items).toBeElementsArrayOfSize(1);
expect(await btn.isDisplayed()).toBe(true);
await expect(btn).toBeDisplayed();
await $('//android.view.ViewGroup[3]').click();
await $(byTestId('proceed-button')).click();
const text = await el.getText();
await expect(el).toHaveText('Products');
expect(text).toBe('Products');
```
