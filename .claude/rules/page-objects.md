---
paths:
  - 'test/pageobjects/**/*.ts'
  - 'test/components/**/*.ts'
  - 'test/helpers/**/*.ts'
---

# Page Objects, components, helpers

- One class per screen/component, exported as a singleton: `export const productsPage = new ProductsPage();`.
- Elements are getters returning `$()`/`$$()` (lazy, re-queried on every access — no stale elements):
  `get productList(): ChainablePromiseElement { return $(byTestId('product-list')); }`
- Selectors via `byTestId()` / `byA11y()` / `byText()` from `test/helpers/selectors.ts`; no raw selector strings
  inside methods. Placeholders are reported as `text` of an empty field: never assert emptiness with `toHaveText`.
- Repeated testIDs inside list cards (`product-price`, `add-to-cart-button`): find the card by content
  (`~View details for <name>`), then query its children.
- Methods = user actions named by intent (`addToCart(name)`), return `Promise<void>` or a value. No `expect` (ESLint blocks it).
- Before acting on dynamic content, wait for the state you need: `await el.waitForDisplayed({ timeoutMsg })`
  (`waitForClickable` is browser-only and throws in a native session); lists — wait for the first item, then query.
- `browser.waitUntil(fn, { timeout, timeoutMsg })` — `timeoutMsg` is mandatory and says what was expected.
- Find items in lists by content (name/text), never by index.
- Shared UI → `test/components`, composed into screens as fields, not inherited.
- Modals and pickers move when the keyboard opens or closes: re-query the target (getters do it) after the keyboard state changes.
- Helpers that change app state (`launchCleanApp`, `loginViaUi`, API setup such as `createUser`) live in `test/helpers`
  and are used in `beforeEach` or at the start of the test.
