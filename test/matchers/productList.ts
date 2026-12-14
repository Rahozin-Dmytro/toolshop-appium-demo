import { browser, expect } from '@wdio/globals';

/** What the matcher reads the list through: `productsPage`. */
interface ProductList {
  productNames(): Promise<string[]>;
}

/** Search answers come in relevance order, so by default both lists are compared sorted by name. */
function comparable(names: string[], inOrder: boolean): string[] {
  return inOrder ? names : [...names].sort();
}

/**
 * UiAutomator reports only the cards on screen (React Native drops the rest from the tree, even with
 * `allowInvisibleElements`), so no built-in matcher sees a list longer than a screen. This one reads every screen through
 * the page object and, like the built-in matchers (`waitUntil` of expect-webdriverio), reads again from the top until the
 * list matches (under `.not`: stops matching) or `waitforTimeout` runs out, and a read that fails (a card going stale
 * while the list re-renders) is retried too; its error is thrown only when no read succeeded. The deadline is checked
 * between reads and one read scrolls through the whole list, so a failing check can last one read longer than
 * `waitforTimeout`: that is the read in progress, not a reason to raise the timeout.
 */
expect.extend({
  async toListProducts(received: ProductList, expected: string[], options: { inOrder?: boolean } = {}) {
    const timeout = browser.options.waitforTimeout;
    if (timeout === undefined) throw new Error('waitforTimeout is missing in wdio.conf.ts');
    const inOrder = options.inOrder ?? false;
    const isNot = Boolean(this.isNot);
    const want = comparable(expected, inOrder);
    const deadline = Date.now() + timeout;
    let shown: string[] | undefined;
    let readError: unknown;
    do {
      try {
        shown = comparable(await received.productNames(), inOrder);
      } catch (error) {
        readError = error;
      }
    } while ((shown === undefined || this.equals(shown, want) === isNot) && Date.now() < deadline);
    if (shown === undefined) throw readError;
    const listed = shown;
    return {
      pass: this.equals(listed, want),
      message: () =>
        `${this.utils.matcherHint('toListProducts', 'productsPage', 'expected', { isNot })}\n\n` +
        `Every card of the product list, ${inOrder ? 'in this order' : 'as a set (both sorted by name)'}:\n` +
        this.utils.printDiffOrStringify(want, listed, 'Expected', 'Received', true),
    };
  },
});
